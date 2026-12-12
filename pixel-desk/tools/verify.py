"""Pixel: every check on the 3D model, for v1 (default) and v2 (V2_PANEL = True).

    python3 tools/verify.py            # both versions, about 2 minutes
    python3 tools/verify.py --v1       # only v1 (what generate.py exports by default)

Checks: collisions between the printed parts and with the bought parts (the blue-board screen and everything on
its back, both ways up; Pi 4 with its plugs; Stream Deck module / keys / USB-C plug; option tray; v2 front-panel
parts and LED strip), no screws (every joint is locked in every direction by a printed pin, the stand's tube and
clip, or an interlock; each part can be put in its place, and each pin, clip and latch clicks without bending too
far), screen mounting (glass pocket and centring ribs, window, lip, the CRT back's 4 posts on the
brass rings, the back pinned on the bezel, free depth behind the PCB, optional tape) in the monitor and in
ScreenMountTest, ScreenPostTest, the sandwich test, the cables' way and their lengths,
Stream Deck fit test (same windows, margins and pocket as the real keyboard), print checks (build volume, mesh health, overhangs, thin walls), filament, stability.
Exit code 0 when every check passes.
"""
import argparse
import sys
import time
import warnings

import numpy as np
import shapely
import shapely.ops
import trimesh

import checks
import mocks

g = mocks.g
warnings.filterwarnings("ignore")
np.seterr(all="ignore")

FAILS = []
# Intentionally thin features, with the reason (they are reported, not failed)
THIN_OK = {"PixelKeyboardLeds": "the translucent LED bar is 0.8 mm thick on purpose (light guide)"}

# bought parts, for the stability estimate (grams)
SCREEN_G, PI_G, SD_MODULE_G, CABLES_G, SPEAKER_G = 250.0, 70.0, 120.0, 40.0, 74.0   # screen [measure]


def check(ok, label, detail=""):
    print(("  OK    " if ok else "  FAIL  ") + label + (f"  [{detail}]" if detail else ""))
    if not ok:
        FAILS.append(label)
    return ok


def ov(a, b):
    if not (np.all(a.bounds[0] < b.bounds[1]) and np.all(a.bounds[1] > b.bounds[0])):
        return 0.0
    return round(abs(a.intersection(b, engine="manifold").volume), 3)


def no_overlap(group_a, group_b, label, skip=()):
    bad = []
    for ka, a in group_a.items():
        for kb, b in group_b.items():
            if ka == kb or (ka, kb) in skip or (kb, ka) in skip:
                continue
            v = ov(a, b)
            if v > 0.01:
                bad.append(f"{ka} x {kb}: {v} mm3")
    check(not bad, label, "; ".join(bad[:6]))
    return bad


def moved(m, v):
    mm = m.copy()
    mm.apply_translation(v)
    return mm


def hits(group, others, v=(0.0, 0.0, 0.0)):
    """Overlap (mm3) between a group of parts moved by v and other parts."""
    return sum(ov(moved(a, v), b) for a in group for b in others)


def locked(group, others, dirs, label, step=1.0, free=None):
    """A joint holds: moved by `step` mm in each direction of dirs (name -> unit vector), the group runs into the
    others. free = (parts, vector, what): without the lock (parts = the others without it), that move is free, so the
    lock is what holds."""
    loose = [k for k, v in dirs.items() if hits(group, others, np.multiply(v, step)) < 0.05]
    extra = ""
    ok = not loose
    if free is not None:
        parts, v, what = free
        ok = ok and hits(group, parts, np.multiply(v, step)) < 0.01
        extra = f"; {what}"
    check(ok, label, ("loose: " + ", ".join(loose)) if loose else f"blocked {', '.join(dirs)}{extra}")


def no_pass(group, others, v, steps, label, detail=""):
    """A part can be put in its place: on its way (v times each of steps), the group touches nothing."""
    bad = [d for d in steps if hits(group, others, np.multiply(v, d)) > 0.01]
    check(not bad, label, (f"touches at {bad} mm" if bad else detail))


SIX = {"left": (-1.0, 0, 0), "right": (1.0, 0, 0), "forward": (0, -1.0, 0), "back": (0, 1.0, 0), "down": (0, 0, -1.0), "up": (0, 0, 1.0)}
E_PLA = 3000.0                                                       # MPa, for the springs' forces (rough)
MAX_STRAIN = 0.015                                                   # PLA yields at about 2 %: the springs stay under 1.5 %


def spring(delta, length, width, thick):
    """A straight spring arm bent sideways by delta at its end: (strain at its root, force in N)."""
    return 1.5 * width * delta / length ** 2, 3 * E_PLA * (thick * width ** 3 / 12) * delta / length ** 3


def slim_pin(P, A, Wd):
    """A pin with its 2 prongs squeezed (no bumps): what goes through the narrow part of its hole."""
    M = g.frame(P, A, Wd)
    return g.I(g.pin_at(P, A, Wd), g.lbox(M, -g.PIN_W / 2, g.PIN_W / 2, -5.0, 20.0, -5.0, 5.0))


def pins_ok(places, parts, label):
    """Each pin of places (name, P, A, Wd), in the parts it goes through: it can be pushed in (squeezed, it touches
    nothing on its way), it stops on its head, and its bumps keep it in."""
    stuck, deep, out = [], [], []
    for name, P, A, Wd in places:
        A = np.asarray(A, float)
        pin, slim = g.pin_at(P, A, Wd), slim_pin(P, A, Wd)
        if any(hits([slim], parts, -A * d) > 0.01 for d in (0.0, 1.0, 2.5, 4.0, 6.0, 8.0, 10.0, 12.0)):
            stuck.append(name)
        if hits([pin], parts, A * 0.4) < 0.05:
            deep.append(name)
        if hits([pin], parts) > 0.01 or hits([pin], parts, -A * 0.6) < 0.05:
            out.append(name)
    check(not (stuck or deep or out), label,
          "; ".join(f"{t}: {', '.join(n)}" for t, n in (("cannot go in", stuck), ("no stop", deep), ("not kept in", out)) if n))


def tilted(m, hinge, deg, pull=0.0):
    """A part tilted about the X axis through hinge (its top going backwards), then pulled straight back."""
    mm = m.copy()
    mm.apply_transform(trimesh.transformations.rotation_matrix(np.radians(-deg), [1, 0, 0], hinge))
    mm.apply_translation([0.0, pull, 0.0])
    return mm


def hooks_ok(back, front, fixed, hinge, label, riders=()):
    """A back that closes on 2 hooks, like a battery cover: tilted about the bottom edge of the joint, it touches
    neither the front nor what is in it, at any angle; tilted HOOK_TILT or more, it pulls straight off; tilted less,
    or not at all, its hooks hold it (without any pin). fixed: what stays in the front (the screen lying in it).
    riders: the same things when they stay on the back instead (the screen lying on the 4 posts, the front lifted off
    it): they must not touch the front either."""
    others = [front, *fixed]
    angles = (1, 2, 3, 4, 6, 8, 10, 12, 15, 18, 22, 26, 30, 35, 40)
    jam = [deg for deg in angles if sum(ov(tilted(back, hinge, deg), o) for o in others) > 0.01
           or sum(ov(tilted(r, hinge, deg), front) for r in riders) > 0.01]
    pulls = (0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16)
    stuck = [deg for deg in (g.HOOK_TILT, g.HOOK_TILT + 8, g.HOOK_TILT + 20)
             if any(sum(ov(tilted(back, hinge, deg, d), o) for o in others) > 0.01
                    or sum(ov(tilted(r, hinge, deg, d), front) for r in riders) > 0.01 for d in pulls)]
    held = ov(tilted(back, hinge, 0.0, 1.0), front) > 0.05 and any(ov(tilted(back, hinge, g.HOOK_TILT - 4.0, d), front) > 0.05 for d in pulls[:6])
    e = g.HOOK[0]
    check(not jam and not stuck and held, label,
          (f"touches when tilted {jam} deg; " if jam else "") + (f"does not pull off from {stuck} deg; " if stuck else "")
          + ("" if held else "the hooks do not hold; ") + f"teeth {e} mm high behind {e} mm sills, both at 45 deg and rigid; the back turns freely "
          f"from closed to 40 deg, pulls straight off from {g.HOOK_TILT:.0f} deg on, and is held when tilted less (no pin needed for that)")


def print_minutes(m, flow=10.0, layer=0.2, per_layer=4.0, start=4.0):
    """Rough print time on a Bambu Lab P2S (minutes): the extruded volume at a modest average flow (mm3/s, small
    parts are mostly walls), a few seconds per layer change, and the start sequence (heating, levelling)."""
    v = g.filament_g(m) / 1.24 * 1000.0
    return v / flow / 60.0 + m.extents[2] / layer * per_layer / 60.0 + start


def section(m, w):
    """Material of a mesh at height w (a Z section), as one shapely geometry."""
    from shapely.ops import unary_union
    return unary_union(checks._section_polys(m, np.array([0.0, 0.0, w]), np.array([0.0, 0.0, 1.0]))[0])


def sd_fit_test(asm, prn):
    """StreamDeckFitTest against the real keyboard, all in the keyboard's local frame (w = 0 under the top plate)."""
    to_local = np.linalg.inv(g.kb_frame())
    loc = lambda m: m.copy().apply_transform(to_local)                                    # noqa: E731
    test = g.build_sd_fit_test()
    top, base = loc(asm["PixelKeyboardTop"]), loc(asm["PixelKeyboardBase"])
    body, keys, _, _ = mocks.sd_module()
    body, keys = loc(body), [loc(k) for k in keys]
    check(ov(body, test) + sum(ov(k, test) for k in keys) < 0.01, "Stream Deck fit test vs module body and 15 keys")
    # key windows: same outline as the real top inside the test's footprint, so the same margins around each key
    w = g.KB_TOP_T / 2
    t_sec, r_sec = section(test, w), section(top, w)
    foot = shapely.geometry.Polygon(max(t_sec.geoms, key=lambda q: q.area).exterior) if hasattr(t_sec, "geoms") \
        else shapely.geometry.Polygon(t_sec.exterior)
    diff = t_sec.symmetric_difference(r_sec.intersection(foot)).area
    k_secs = [section(k, w) for k in keys]
    m_test = [ks.distance(t_sec) for ks in k_secs]
    m_real = [ks.distance(r_sec) for ks in k_secs]
    check(diff < 0.5 and max(abs(a - b) for a, b in zip(m_test, m_real)) < 0.01 and min(m_test) > 0.2,
          "fit test: the 15 key windows are the real keyboard top's, with the same margins around the keys",
          f"{len(g.kb_key_windows())} windows, outline difference {diff:.2f} mm2, key margin {min(m_test):.3f} mm "
          f"(real top {min(m_real):.3f} mm, KEY_CUT {g.KEY_CUT} mm), keys stick out {max(k.bounds[1][2] for k in keys) - g.KB_TOP_T:.1f} mm")
    # module pocket: same side clearance as the base, rim down to the base's ledge
    wm = -g.MOD_T / 2
    b_sec, bt_sec = section(body, wm), section(test, wm)
    c_test, c_base = b_sec.distance(bt_sec), b_sec.distance(section(base, wm))
    u0, u1, v0, v1 = g.mod_pocket()
    vm = (v0 + v1) / 2
    ledge = g.slab(u0 + 0.5, u0 + g.MOD_LEDGE - 0.5, vm - 5, vm + 5, -g.MOD_DEPTH - 0.5, -g.MOD_DEPTH - 0.1)
    above = g.slab(u0 + 0.5, u0 + g.MOD_LEDGE - 0.5, vm - 5, vm + 5, -g.MOD_DEPTH + 0.1, -g.MOD_DEPTH + 0.5)
    ledge_ok = ov(ledge, base) / ledge.volume > 0.95 and ov(above, base) < 0.01
    check(abs(c_test - c_base) < 0.01 and abs(test.bounds[0][2] + g.MOD_DEPTH) < 0.01 and ledge_ok,
          "fit test: module pocket like the base's, rim down to the ledge",
          f"side clearance {c_test:.2f} mm (base {c_base:.2f} mm, MOD_CLR), rim {g.MOD_DEPTH:.1f} mm deep (MOD_DEPTH): "
          f"the module's back sits {g.MOD_DEPTH - g.MOD_T:.1f} mm inside its edge, the foam's room")
    m = prn["StreamDeckFitTest"]
    grams, mins = g.filament_g(m), print_minutes(m)
    check(grams < 25.0 and mins < 60.0 and m.extents[2] < 15.0, "fit test is a quick print",
          f"{m.extents[0]:.1f} x {m.extents[1]:.1f} x {m.extents[2]:.1f} mm, ~{grams:.0f} g, about {mins:.0f} min on the P2S")


def section_y(m, y):
    """Material of a mesh in the plane Y = y, as one shapely geometry in (X, Z)."""
    polys = checks._section_polys(m, np.array([0.0, y, 0.0]), np.array([0.0, 1.0, 0.0]))[0]
    return shapely.ops.unary_union([shapely.ops.transform(lambda a, b: (b, a), p) for p in polys])   # (Z, X) -> (X, Z)


def holes_of(geom):
    return [shapely.geometry.Polygon(i) for q in getattr(geom, "geoms", [geom]) for i in q.interiors]


def eq_d(poly):
    return 2 * (poly.area / np.pi) ** 0.5


def picture():
    """The picture's outline on the glass, seen from the front, the screen as measured (picture upright)."""
    return shapely.geometry.box(g.PIC_DX - g.PIC_W / 2, g.PIC_DZ - g.PIC_H / 2, g.PIC_DX + g.PIC_W / 2, g.PIC_DZ + g.PIC_H / 2)


def win_ok(lip, label):
    """The window (biggest hole in a lip section, glass-centre coordinates) is centred on the picture and lies inside
    it, WIN_OVER in from each edge: the lip hides the black border all around. The lip covers >= LIP_MIN of the glass."""
    hole = max(holes_of(lip), key=lambda q: q.area)
    hx0, hz0, hx1, hz1 = hole.bounds
    px0, pz0, px1, pz1 = picture().bounds
    over = dict(left=hx0 - px0, right=px1 - hx1, top=pz1 - hz1, bottom=hz0 - pz0)
    check(picture().contains(hole) and min(over.values()) >= g.WIN_OVER - 0.05
          and abs((hx0 + hx1) / 2 - g.PIC_DX) < 0.05 and abs((hz0 + hz1) / 2 - g.PIC_DZ) < 0.05,
          f"{label}: the window is on the picture, the lip hides the black border all around",
          f"window {hx1 - hx0:.1f} x {hz1 - hz0:.1f} mm, centred on the picture ({g.PIC_W:.1f} x {g.PIC_H:.1f} mm, "
          f"off-centre by {g.PIC_DX:+.1f} / {g.PIC_DZ:+.1f} mm: black border {g.SCR_BORDER['left']:.0f} left, "
          f"{g.SCR_BORDER['right']:.0f} right, {g.SCR_BORDER['top']:.0f} top, {g.SCR_BORDER['bottom']:.0f} bottom); "
          "the lip covers the picture's edge by " + ", ".join(f"{v:.1f} {k}" for k, v in over.items()) + " mm")
    glass = shapely.geometry.box(-g.SCR_W / 2, -g.SCR_H / 2, g.SCR_W / 2, g.SCR_H / 2)
    ring_ = glass.difference(hole)
    lip_x = min(hx0 + g.SCR_W / 2, g.SCR_W / 2 - hx1); lip_z = min(hz0 + g.SCR_H / 2, g.SCR_H / 2 - hz1)   # narrowest side
    check(min(lip_x, lip_z) >= g.LIP_MIN - 0.03 and ring_.geom_type == "Polygon" and len(ring_.interiors) == 1,
          f"{label}: a continuous lip covers the glass's black border all around",
          f"at least {lip_x:.1f} mm on the sides, {lip_z:.1f} mm at the top/bottom (LIP_MIN {g.LIP_MIN}); the back's posts hold the glass on it")


def screen_mount(parts, holder, y_lip, label, cx=0.0, cz=0.0, posts=None):
    """The blue-board screen in a holder (ScreenMountTest, or the real bezel + CRT back), both ways up: nothing
    printed touches the screen, its connectors, the ribbon's fold, its wires (or the optional tape); nothing printed
    in the free depth behind the PCB except the 4 posts at the corner rings (posts = the part that carries them);
    the ribs centre the glass; the pocket is the fit test's; the optional tape stays on the black border."""
    yg = y_lip + g.TAPE_T
    tape = mocks.tape(cx, cz, y_lip) if g.TAPE_T > 0 else None
    skip = [("rings", posts)] if posts else []
    for flip in (False, True):
        scr = mocks.blue_screen(cx, cz, yg, flip)
        if tape is not None:
            scr["tape"] = tape
        no_overlap(scr, parts, f"{label}: screen (glass, PCB, brass rings, DSI connector + ribbon fold, power plug + "
                               f"wires, Backlight switch, Pi standoffs) vs printed parts, "
                               f"{'turned 180 deg' if flip else 'as on the photo'}", skip=skip)
    zone = mocks.scr_free_zone(cx, cz, yg)
    if posts:
        a = g.SCR_POST_D / 2 + 1.5
        cut = []
        for x, z in g.scr_holes(cx, cz):
            sx, sz = np.sign(x - cx), np.sign(z - cz)
            xs_, zs_ = sorted([x - sx * a, x + sx * 20]), sorted([z - sz * a, z + sz * 20])
            cut.append(g.slab(xs_[0], xs_[1], yg, yg + 100, zs_[0], zs_[1]))
        zone = g.D(zone, *cut)
    v = sum(ov(zone, m) for m in parts.values())
    check(v < 0.01, f"{label}: {g.SCR_BACK_FREE:.0f} mm free behind the PCB" + (" except at the 4 corner rings" if posts else ""),
          f"{v} mm3 in the zone")
    glass = shapely.geometry.box(-g.SCR_W / 2, -g.SCR_H / 2, g.SCR_W / 2, g.SCR_H / 2)
    if tape is not None:
        strips = [shapely.affinity.translate(t, -cx, -cz) for t in g.tape_strips(cx, cz)]
        pic = picture()
        win = shapely.geometry.box(g.VIEW_DX - g.WIN_W / 2, g.VIEW_DZ - g.WIN_H / 2, g.VIEW_DX + g.WIN_W / 2, g.VIEW_DZ + g.WIN_H / 2)
        lip = shapely.affinity.translate(section_y(holder, y_lip - 0.3), -cx, -cz)
        to_win = min(t.distance(win) for t in strips)
        on_lip = max(t.difference(lip).area for t in strips)
        inside = all(glass.buffer(-g.TAPE_EDGE + 0.01).contains(t) for t in strips)
        sw_, ew_ = g.tape_widths()
        check(inside and to_win >= g.TAPE_GAP - 0.01 and not any(t.intersects(pic) for t in strips) and on_lip < 0.01,
              f"{label}: the optional tape is on the black border only, with the lip behind it",
              f"{g.TAPE_T:.1f} mm tape (TAPE_T), strips {sw_:.1f} mm on the sides, {ew_:.1f} mm at the top and bottom")
    else:
        print(f"        {label}: no tape (TAPE_T = 0): the glass sits directly on the lip")
    # ribs: SCR_CLR - SCR_RIB all around the measured glass
    sec = shapely.affinity.translate(section_y(holder, yg + 2.0), -cx, -cz)
    gap = glass.exterior.distance(sec)
    pocket = max(holes_of(sec), key=lambda q: q.area)
    x0, z0, x1, z1 = pocket.bounds
    pw, ph = g.scr_pocket()
    n_ribs = len(g.scr_ribs())
    # the gap: 0.15 mm was too tight on a real print (the frame had to flex), and so was 0.45 with the 166 x 100 pocket
    # (Nov 9: the screen needs 2 mm more both ways): 1.45 mm to the measured glass
    check(abs((x1 - x0) - pw) < 0.05 and abs((z1 - z0) - ph) < 0.05 and abs(gap - (g.SCR_CLR - g.SCR_RIB)) < 0.05
          and n_ribs == 8,
          f"{label}: the pocket centres the glass",
          f"{x1 - x0:.2f} x {z1 - z0:.2f} mm (glass + {g.SCR_CLR} mm, like the fit test), {n_ribs} ribs leave {gap:.2f} mm "
          f"to the glass")


def posts_ok(asm, prn):
    """The 4 posts of the CRT back on the 4 brass rings, with the back pinned on the bezel."""
    cx, cz = g.screen_box()
    bezel, back = asm["PixelMonitorFront"], asm["PixelMonitorBack"]
    yb = g.y_pcb_back()
    tip = yb + g.SCR_NUT_H
    c0, c1 = g.cup_y()
    # cups: coaxial with the rings, the right size, the ring fits inside with clearance
    sec = section_y(back, (c0 + c1) / 2)
    cups = []
    for x, z in g.scr_holes(cx, cz):
        near = [q for q in holes_of(sec) if q.centroid.distance(shapely.geometry.Point(x, z)) < 0.05]
        cups.append(eq_d(near[0]) if near else 0.0)
    rings = mocks.blue_screen(cx, cz, g.y_glass())["rings"]
    rad = (min(cups) - g.SCR_NUT_D) / 2
    check(len(cups) == 4 and min(cups) > g.SCR_CUP_D - 0.1 and max(cups) < g.SCR_CUP_D + 0.05 and rad >= 0.2,
          "4 posts: a cup on each brass ring (6 mm from the glass edges), coaxial",
          f"cups {np.mean(cups):.2f} mm (SCR_CUP_D) over {g.SCR_NUT_D:.1f} mm rings: {rad:.2f} mm all around")
    # squeeze: the cup's bottom against the ring's tip, the rim clear of the PCB
    face = section_y(back, c1 + 0.05)
    bottoms = sum(1 for x, z in g.scr_holes(cx, cz) if face.contains(shapely.geometry.Point(x, z)))
    squeeze = tip - c1
    rim_gap = c0 - yb
    v_ring = ov(rings, back)
    exp = sum(np.pi * (g.SCR_NUT_D / 2) ** 2 * squeeze for _ in range(4))
    check(bottoms == 4 and 0.1 <= squeeze <= 0.5 and rim_gap >= 0.8 and abs(v_ring - exp) / exp < 0.15,
          "the closed back presses the 4 rings: the glass is held on the lip",
          f"cup bottoms {squeeze:.1f} mm into the ring tips (SCR_SQUEEZE), rings {g.SCR_CUP_H:.1f} mm deep in their cups, cup rims {rim_gap:.1f} mm from the PCB; with the optional {g.TAKEUP_T:.0f} mm dot (TAKEUP_T) "
          f"it presses {squeeze + g.TAKEUP_T:.1f} mm into the dot")
    # the back's position: rim on the bezel's rear face, 2 hooks in the chin, 2 pinned tongues in the top wall
    places = g.mon_pins()
    pins = [g.pin_at(P, A, Wd) for _, P, A, Wd in places]
    rings_free = hits([back], [rings], (0.0, 1.0, 0.0)) < 0.01
    drop = g.SLOT_UP + g.SLOT_FLARE * 0.5 / (g.BACK_TONGUE[1] + 0.5)   # the bezel hangs on the pinned tongues' tips
    back_top, back_bot = g.PIN_CLR_T - g.PIN_DRAW, g.HOOK_GAP + drop
    check(ov(back, bezel) < 0.01 and max(back_top, back_bot) < squeeze and rings_free and len(places) == 2,
          "the back hooks into the bezel's chin and is pinned in its top wall: the posts cannot back off",
          f"4 tongues {g.BACK_TONGUE[0]:.0f} mm wide, {g.BACK_TONGUE[1]:.0f} mm into the bezel: 2 hooks at the bottom ({g.HOOK_T} mm thick), 2 at the top ({g.PIN_TONGUE_T:.0f} mm) with "
          f"a pin through each, from the bezel's top. The back can come back {back_top:.1f} mm at most at the top (pin {g.PIN_T} mm thick in "
          f"{g.PIN_T + g.PIN_CLR_T} mm holes, the tongues' holes {g.PIN_DRAW} mm nearer their roots), {back_bot:.2f} mm at the bottom "
          f"(the bezel hangs {drop:.2f} mm low on the pinned tongues): less than the squeeze, {squeeze:.1f} mm")
    locked([back], [bezel, *pins], SIX, "monitor: the CRT back is locked on the bezel in every direction, by 2 hooks and 2 pins")
    hinge = np.array([0.0, g.MON_F + g.BEZ_D, g.MON_Z0])
    btn = mocks.power_button()
    inside = [m for k, m in mocks.monitor_screen().items()] + list(mocks.pi_blocks().values()) + [btn["button_body"], btn["button_nut"]]
    on_posts = [m for k, m in mocks.monitor_screen().items() if k != "rings"] + list(mocks.pi_blocks().values())
    hooks_ok(back, bezel, inside, hinge, "monitor: the back closes on its 2 hooks like a battery cover (around the screen, the Pi and its plugs, "
             "the button), and the bezel lifts off the same way with the screen left on the 4 posts", riders=on_posts)
    pins_ok(places, [bezel, back], "monitor: each of the 2 pins can be pushed in from the top, stops on its head and is kept in by its bumps")
    # stiffness: posts with 2 ribs each, merged into the walls
    free_len = []
    for x, z in g.scr_holes(cx, cz):
        y = c0
        while y < g.MON_F + g.BEZ_D + g.BACK_D:
            s_ = section_y(back, y)
            p = shapely.geometry.Point(x, z)
            part = [q for q in getattr(s_, "geoms", [s_]) if q.buffer(0.01).contains(p)]
            if part and part[0].area > 200:                     # joined to the back's wall
                break
            y += 1.0
        free_len.append(y - c0)
    check(max(free_len) <= 12.0, "the posts are stiff: ribbed and joined to the back's walls",
          f"post {g.SCR_POST_D:.0f} mm with 2 ribs of {g.SCR_POST_RIB} mm, free over {max(free_len):.0f} mm only")
    pt = prn["ScreenPostTest"]
    cup_t = section(pt, pt.bounds[1][2] - g.SCR_CUP_H / 2)
    d_t = max(eq_d(q) for q in holes_of(cup_t))
    deep = section(pt, pt.bounds[1][2] - g.SCR_CUP_H - 0.1)
    check(abs(d_t - np.mean(cups)) < 0.05 and not holes_of(deep) and g.filament_g(pt) < 3.0,
          "post test: the same cup as the back's posts", f"{d_t:.2f} mm, {g.SCR_CUP_H} mm deep, ~{g.filament_g(pt):.0f} g, "
          f"about {print_minutes(pt):.0f} min")


def power_button_ok(asm):
    """The real 12 mm power button on the monitor's chin: the hole, hidden by the head; a front wall for its nut
    and a pocket behind it; the button and its wires clear of the screen, the Pi behind it, the posts, the tabs and
    the stand; its wires reach the Pi's pins."""
    bezel, back = asm["PixelMonitorFront"], asm["PixelMonitorBack"]
    x, z, yf, ye = g.mon_btn()
    f = g.MON_F
    sec = section_y(bezel, f + g.BTN_WALL / 2)
    near = [q for q in holes_of(sec) if q.distance(shapely.geometry.Point(x, z)) < 0.01]
    hole = near[0] if near else shapely.geometry.Polygon()
    fits = hole.contains(shapely.geometry.Point(x, z).buffer(g.BTN_HOLE / 2 - 0.05))
    hidden = shapely.geometry.Point(x, z).buffer(g.BTN_HEAD_D / 2 - 0.1).contains(hole)
    check(bool(near) and fits and hidden, "power button: a real 12.2 mm hole in the monitor's chin, hidden by the head",
          f"bottom right of the bezel, X {x:+.0f} mm, {g.MON_BTN_Z:.1f} mm above its bottom (MON_BTN_X, MON_BTN_Z), "
          f"{g.BTN_HOLE} mm (BTN_HOLE); engraved ring {g.BTN_HEAD_D + 1.6:.1f} to {g.BTN_HEAD_D + 3.0:.1f} mm around the head")
    ann = g.D(g.cyl_y(x, z, f + 0.8, yf - 0.05, g.BTN_NUT_D + 1.0), g.cyl_y(x, z, f - 1, yf + 1, g.BTN_HOLE + 0.6))
    room = g.cyl_y(x, z, yf + 0.05, f + g.BEZ_D + 1.0, g.BTN_NUT_D + 1.5)
    seat = ov(ann, bezel) / ann.volume
    bot = (z - g.BTN_POCKET_D / 2) - g.MON_Z0
    top = (g.screen_box()[1] - g.scr_pocket()[1] / 2) - (z + g.BTN_POCKET_D / 2)
    check(seat > 0.95 and ov(room, bezel) < 0.01 and min(bot, top) >= 2.0,
          "power button: a 2.4 mm front wall for its nut, and a pocket behind it",
          f"front wall {g.BTN_WALL} mm (BTN_WALL), pocket {g.BTN_POCKET_D:.0f} mm for the {g.BTN_NUT_D:.0f} mm nut; "
          f"{bot:.1f} mm of bezel under the pocket, {top:.1f} mm to the glass pocket")
    btn = mocks.power_button()
    others = {"bezel": bezel, "back": back, "stand": asm["PixelStand"], "case": asm["PixelCase"], "tube": asm["PixelStandTube"],
              **{k: m for k, m in asm.items() if k.startswith("PixelPin (monitor")},
              **{f"cables/{k}": m for k, m in mocks.cable_bundle().items()},
              **{f"screen/{k}": m for k, m in mocks.monitor_screen().items()},
              **{f"pi/{k}": m for k, m in mocks.pi_blocks().items()}}
    bad = []
    for k, m in btn.items():
        for o, mm in others.items():
            if k == "button_body" and o == "bezel":
                continue                                            # it goes through its hole
            if ov(m, mm) > 0.01:
                bad.append(f"{k} x {o}")
    check(not bad and ov(btn["button_body"], bezel) < 0.01, "power button (head, body, nut) and its 2 wires vs bezel, CRT back "
          "and its posts and tongues, pins, stand and its tube, screen + connectors, the Pi and its plugs, the cables", "; ".join(bad))
    L = mocks.btn_wire_length()
    ext = 200.0
    check(L + 30.0 <= g.BTN_LEAD + ext, "power button wires: long enough with a 20 cm Dupont extension",
          f"path about {L:.0f} mm + 30 mm (button -> along the monitor's floor -> up to the Pi's pins {g.BTN_PINS[0]} and "
          f"{g.BTN_PINS[1]}, behind the screen): the {g.BTN_LEAD / 10:.0f} cm leads + 20 cm Dupont wires joined by 2 Wago")


def mount_test(prn):
    """ScreenMountTest."""
    print("-- screen mount test")
    test = g.build_mount_test()
    screen_mount({"ScreenMountTest": test}, test, 0.0, "mount test")
    rim_top = g.TAPE_T + g.SCR_T + g.SMT_MARGIN
    a_in, a_out = section_y(test, rim_top - 0.05).area, section_y(test, rim_top + 0.05).area
    check(a_out < 0.01 * a_in and 0.3 <= g.SMT_MARGIN <= 0.5, "mount test: the rim stands just proud of the PCB's back",
          f"rim {rim_top:.1f} mm deep for tape + glass + PCB {g.TAPE_T + g.SCR_T:.1f} mm: the PCB sits {g.SMT_MARGIN:.1f} mm "
          f"under its edge (SMT_MARGIN)")
    win_ok(section_y(test, -g.SMT_LIP / 2), "mount test")
    m = prn["ScreenMountTest"]
    grams, mins = g.filament_g(m), print_minutes(m)
    check(grams < 30.0 and mins < 90.0, "mount test is a quick print",
          f"{m.extents[0]:.1f} x {m.extents[1]:.1f} x {m.extents[2]:.1f} mm, ~{grams:.0f} g, about {mins:.0f} min on the P2S")


def sandwich_test(prn):
    """ScreenSandwichFront + ScreenSandwichBack: the screen clamped as in the monitor, with the Pi on its back."""
    front, back = g.build_sandwich_test()
    place = trimesh.transformations.translation_matrix([g.screen_box()[0], g.y_lip(), g.screen_box()[1]])
    F, B = front.copy(), back.copy()
    F.apply_transform(place); B.apply_transform(place)
    scr = mocks.monitor_screen()
    rings = scr["rings"]
    exp = 4 * np.pi * (g.SCR_NUT_D / 2) ** 2 * g.SCR_SQUEEZE
    v_ring = ov(rings, B)
    others = {k: m for k, m in scr.items() if k != "rings"}
    hits = [f"{k} x front" for k, m in scr.items() if ov(m, F) > 0.01] + [f"{k} x back" for k, m in others.items() if ov(m, B) > 0.01]
    check(not hits and abs(v_ring - exp) / exp < 0.15 and ov(F, B) < 0.01,
          "sandwich test: the glass on the real window's lip, the 4 real cups pressing on the brass rings, nothing else touched",
          f"squeeze {g.SCR_SQUEEZE} mm on each ring, as in the monitor; " + ("; ".join(hits) or "no other contact"))
    zone = mocks.scr_free_zone(*g.screen_box(), g.y_glass())
    posts = g.U([g.cyl_y(x, z, g.y_pcb_back() - 1, g.y_pcb_back() + 40, g.SCR_POST_D + 0.2) for x, z in g.scr_holes(*g.screen_box())])
    free = ov(g.D(zone, posts), B) + ov(zone, F)
    check(free < 0.01 and g.SW_PLATE >= g.SCR_BACK_FREE, f"sandwich test: {g.SCR_BACK_FREE:.0f} mm free behind the PCB except at the 4 posts",
          f"the back's plate is {g.SW_PLATE:.0f} mm behind the PCB (SW_PLATE)")
    pis = mocks.pi_blocks()
    bad = [f"{k} x {n}" for k, m in pis.items() for n, part in (("front", F), ("back", B)) if ov(m, part) > 0.01]
    hole_x = g.scr_pocket()[0] / 2 - g.SW_BAND
    reach = all(abs(m.bounds[0][0] - g.screen_box()[0]) < hole_x and abs(m.bounds[1][0] - g.screen_box()[0]) < hole_x
                for k, m in pis.items() if k in ("board", "usb2", "usb3", "eth", "heatsink", "gpio", "plug_power_adapter"))
    check(not bad and reach, "sandwich test: the Pi stays on the screen's back, with its heatsink and every plug in (USB and USB-C "
          "adapters, mic, 4 Dupont), inside the back's opening", "; ".join(bad))
    # the same joint as the monitor's: 2 hooks at the bottom, 2 pinned tongues at the top
    places = [(n, place[:3, :3] @ np.array(P) + place[:3, 3], A, Wd) for n, P, A, Wd in g.sw_pins()]
    pins = [g.pin_at(P, A, Wd) for _, P, A, Wd in places]
    yj, z_top, z_bot = g.sw_joint()
    locked([B], [F, *pins], SIX, "sandwich test: the back is locked on the front in every direction, without a screw")
    hinge = place[:3, :3] @ np.array([0.0, yj, z_bot]) + place[:3, 3]
    hooks_ok(B, F, list(scr.values()) + list(pis.values()), hinge,
             "sandwich test: the back closes on its 2 hooks like the monitor's (around the screen and the Pi with its plugs), either part moving",
             riders=[m for k, m in scr.items() if k != "rings"] + list(pis.values()))
    pins_ok(places, [F, B], "sandwich test: each of the 2 pins can be pushed in, stops on its head and is kept in by its bumps")
    mon = {round(z - g.MON_Z0, 3) for _, z, _, _ in g.back_tongues()}
    tst = {round(z - (z_bot if not top else z_top - g.BEZ_H), 3) for _, z, _, top in g.sw_tongues()}
    same = abs(yj - (g.TAPE_T + g.SCR_T + g.BEZ_RIM)) < 1e-6 and mon == tst
    check(same and len(places) == 2, "sandwich test: its joint is the monitor's (same plane behind the PCB, same tongues, hooks and pins at the same heights)",
          f"joint plane {g.BEZ_RIM:.0f} mm behind the PCB like the bezel's rear face; top blocks {g.BEZ_TOP:.0f} mm thick like the bezel's top (BEZ_TOP), "
          f"bottom blocks {g.SW_CHIN:.0f} mm (SW_CHIN)")
    grams = g.filament_g(prn["ScreenSandwichFront"]) + g.filament_g(prn["ScreenSandwichBack"])
    mins = print_minutes(prn["ScreenSandwichFront"]) + print_minutes(prn["ScreenSandwichBack"])
    check(grams < 110.0 and mins < 300.0, "sandwich test: two prints and 2 pins", f"~{grams:.0f} g, about {mins:.0f} min for the 2 parts")


def no_screws(asm):
    """Nothing is screwed: what holds each part, in every direction, and how each part is put in its place."""
    print("-- no screws: what holds what")
    names = [k for k in ("PILOT", "CLEAR", "CBORE_D", "STAND_CASE_SCREWS", "STAND_MON_SCREWS", "KB_TOP_SCREWS", "plate_screws")
             if hasattr(g, k)]
    n_pins = len(g.pin_places())
    check(not names and n_pins == 6 and len({tuple(np.round(m.extents, 3)) for k, m in asm.items() if k.startswith("PixelPin")}) <= 3,
          "no screw hole left in the model; one pin for every joint that needs a lock",
          f"{n_pins} pins in Pixel (2 on top of the monitor, 4 on the keyboard's sides), all the same PixelPin.stl; " + (", ".join(names) or "no screw constant left"))
    case, plate, stand, tube, clip = (asm[k] for k in ("PixelCase", "PixelCaseBottom", "PixelStand", "PixelStandTube", "PixelStandClip"))
    bezel, back, base, top = (asm[k] for k in ("PixelMonitorFront", "PixelMonitorBack", "PixelKeyboardBase", "PixelKeyboardTop"))
    mon_pins = [m for k, m in asm.items() if k.startswith("PixelPin (monitor")]
    kb_pins = [m for k, m in asm.items() if k.startswith("PixelPin (keyboard")]
    monitor = [bezel, back, *mon_pins]

    # ---- the pin itself: its 2 prongs bend when the bumps go through the narrow part of the hole
    delta = g.PIN_BUMP[0] - g.PIN_CLR_W / 2
    arm = g.PIN_BUMP[1] + g.PIN_BUMP[0] - g.PIN_SLOT[1]
    prong = (g.PIN_W - g.PIN_SLOT[0]) / 2
    strain, force = spring(delta, arm, prong, g.PIN_T)
    push = 2 * force * (1 + 0.3) / (1 - 0.3)                           # 45 deg ramps, friction 0.3
    shear = 2 * prong * g.PIN_T                                        # mm2 across the 2 prongs
    check(strain <= MAX_STRAIN and delta < g.PIN_SLOT[0] / 2 and prong >= 1.2 and g.PIN_CAV < g.PIN_BUMP[1] and 5.0 <= push <= 40.0,
          "pin: the prongs bend a little to click in, and are free again once in (nothing stays under stress)",
          f"each prong {prong:.1f} mm wide bends {delta:.2f} mm over {arm:.1f} mm: strain {strain * 100:.1f} % (PLA yields at about 2 %); "
          f"about {push:.0f} N to push it in or to lever it out (a thumb); {shear:.1f} mm2 of plastic across the 2 prongs in shear")

    # ---- keyboard top on its base: 4 tabs in 4 pockets, a pin through each one from the keyboard's side
    fr = g.kb_frame()
    kb_dirs = {"left": (-1.0, 0, 0), "right": (1.0, 0, 0), "down the slope": tuple(-fr[:3, 1]), "up the slope": tuple(fr[:3, 1]),
               "into the base": tuple(-fr[:3, 2]), "lifted off": tuple(fr[:3, 2])}
    locked([top], [base, *kb_pins], kb_dirs, "keyboard: the top is locked on the base in every direction",
           free=([base], tuple(fr[:3, 2]), "without the 4 pins it lifts off: the pins are the lock"))
    pins_ok(g.kb_pins(), [base, top], "keyboard: each of the 4 pins can be pushed in from the side, stops on its head and is kept in")
    body, keys, _, _ = mocks.sd_module()
    no_pass([top], [base, body, *keys], tuple(fr[:3, 2]), (0.5, 1, 2, 4, 7, 10, 14),
            "keyboard: the top goes straight down over the 15 keys, its 4 tabs into their pockets")
    lift = g.PIN_CLR_T - g.PIN_DRAW
    check(lift <= 0.25, "keyboard: with its pins in, the top cannot lift by more than a hair", f"{lift:.1f} mm")

    # ---- keyboard on the tower: 2 rails in 2 notches of the front wall, the bottom plate under their heads
    kb = [base, top, *kb_pins]
    locked(kb, [case, plate], {k: SIX[k] for k in ("left", "right", "forward", "back", "up")},
           "keyboard: hooked on the tower's front wall by its 2 rails", free=([case], (0.0, 0.0, -1.0), "the tower lifts straight off them"))
    drop = g.rail_y()[0] - g.KB_D - (g.rail_y()[0] - (g.CASE_Y0 + g.WALL + 0.2)) - g.PLATE_T   # the heads' ramp over the plate's front edge
    locked(kb, [case, plate], {"down, when Pixel is lifted by its tower": SIX["down"]}, "keyboard: the closed bottom plate is under the rails' heads",
           step=drop + 1.0, free=([case], SIX["down"], f"it hangs {drop:.1f} mm lower at most; without the plate it slides out"))
    no_pass(kb, [case], (0.0, 0.0, -1.0), (1, 3, 6, 10, 14, 17, 22), "the tower goes straight down onto the keyboard's rails (bottom plate off)")
    tray = g.build_tray()
    locked([tray], [case, plate], {k: SIX[k] for k in ("left", "right", "forward", "back", "up")}, "option tray: the same 2 rails")
    locked([tray], [case, plate], {"down": SIX["down"]}, "option tray: the bottom plate is under its rails' heads", step=drop + 1.0)

    # ---- bottom plate: a bayonet. In from below, PLATE_SLIDE behind its place; then forward onto the lips; a spring
    # arm clicks in front of a block of the left wall
    S = g.PLATE_SLIDE
    spk = mocks.speaker()
    latch_cut, nose_xy = g.latch_parts()
    nose = g.ext_xy(nose_xy.buffer(0.3), -1.0, g.PLATE_T + 1.0)
    bare = g.D(plate, nose)                                           # the plate with its nose pushed in
    locked([plate], [case], SIX, "bottom plate: locked in the tower in every direction, without a screw or a pin",
           free=([case], (0.0, S, -30.0), "slid back and lowered, it comes out"))
    touch = [d for d in (0.0, 0.5, 1.0, 1.5, 2.5, 4, 8, 15, 30, 45, 62) if hits([plate, spk], [case, *kb], (0.0, S, -d)) > 0.01]
    side = g.CASE_HW - g.WALL - g.spk_box()[1]
    check(not touch and side > g.PLATE_LIP,
          "bottom plate: the tower (and the keyboard hooked on it) goes straight down over it and the speaker, the plate " + f"{S:.0f} mm behind its place",
          (f"touches {touch} mm before the end" if touch else "the side lips and the latch's block pass through the plate's notches, the lips pass "
           f"beside the speaker ({side:.1f} mm from the right wall); the keyboard's rails are in front of the plate"))
    no_pass([bare], [case, *kb], (0.0, 1.0, 0.0), (0.0, 0.5, 1, 2, 3, 4, 5, 6, 6.5),
            "bottom plate: it slides forward onto the lips and under the rails' heads (its nose pushed in by the block)")
    blocked = [d for d in (0.5, 1.0, 2.0, 3.0, 4.0) if hits([plate], [case], (0.0, d, 0.0)) < 0.05]
    bx0, bx1, by0, by1, _ = g.latch_block()
    n_out = bx1 - (bx0 + g.LATCH_NOSE[1])                             # how far the nose is behind the block's face
    L, w, room = g.LATCH_ARM
    strain, force = spring(n_out + 0.1, L - g.LATCH_NOSE[0] / 2 - 1.0, w, g.PLATE_T)
    check(not blocked and strain <= MAX_STRAIN and n_out + 0.1 < room and n_out >= 1.0,
          "bottom plate: its spring arm clicks in front of the left wall's block and stops it from sliding back",
          f"nose {n_out:.1f} mm behind the block's face (straight faces: it cannot ride over); to pass, the arm bends {n_out + 0.1:.1f} mm, "
          f"strain {strain * 100:.1f} %, about {force:.1f} N; {room:.1f} mm of room beside it. A push that would slide the plate back pulls on the arm")
    lip = g.PLATE_LIP
    px0, px1, py0, py1 = g.plate_box()
    feet_ok = all(py0 + 6 < y < py1 - 6 and px0 + 6 < x < px1 - 6 for x, y in g.case_feet())
    arm_zone = latch_cut.buffer(1.0)
    feet_clear = all(shapely.geometry.Point(x, y).buffer(5.25).disjoint(arm_zone) for x, y in g.case_feet())
    check(feet_ok and feet_clear and (py1 - py0) > 140.0, "bottom plate: its 4 rubber feet are on solid plate, clear of the latch",
          f"plate {px1 - px0:.1f} x {py1 - py0:.1f} mm; lips and bevels {lip} x {lip} mm at 45 deg (front edge, 3 on each side); "
          f"a {S + 0.2:.1f} mm gap stays between its rear edge and the back wall, under the tower")

    # ---- monitor + stand + tower: one tube through the three, its flange on the monitor's floor, a clip under the
    # tower's top
    z_end, g0, g1, zf, z_top = g.tube_z()
    flat = {k: SIX[k] for k in ("left", "right", "forward", "back")}
    locked(monitor, [tube], flat, "stand tube: the monitor cannot slide or turn on it (a rectangular tube in a rectangular hole)")
    locked([stand], [tube], flat, "stand tube: the stand is centred on it")
    locked([tube], [case], flat, "stand tube: it is held in the tower's top")
    locked(monitor, [tube], {"up": SIX["up"]}, "stand tube: its flange holds the monitor's floor down", free=([stand, case], SIX["up"], "without the tube the monitor lifts off"))
    locked([tube], [clip], {"up": SIX["up"]}, "stand clip: in the tube's 2 grooves, it stops the tube from coming up")
    locked([clip], [case], {"up": SIX["up"]}, "stand clip: it is against the underside of the tower's top", step=g.CLIP_PLAY + 0.4)
    locked([clip], [tube, case], {"left (out)": SIX["left"], "right (further in)": SIX["right"], "forward": SIX["forward"], "back": SIX["back"]},
           "stand clip: its 2 bumps click behind the tube, it cannot slide out", step=1.5)
    locked([stand], [case, back], {"down": SIX["down"], "up": SIX["up"]}, "stand: clamped between the tower's top and the monitor's floor", step=0.5)
    legs = g.ext_xy(g.clip_outline().difference(shapely.geometry.box(g.tube_box()[1] + 0.2, -1e3, 1e3, 1e3).intersection(
        shapely.geometry.box(-1e3, g.tube_box()[2] + g.TUBE_GROOVE - 0.14, 1e3, g.tube_box()[3] - g.TUBE_GROOVE + 0.14))), g0, g0 + g.CLIP_T)
    cables = list(mocks.cable_bundle().values())
    no_pass([legs], [tube, case, stand, spk, *cables], (-1.0, 0.0, 0.0), (0.0, 2, 5, 10, 16, 24, 32, 45),
            "stand clip: it slides in from the left, under the tower's top, around the tube and the cables in it")
    no_pass([tube], [back, stand, case], (0.0, 0.0, 1.0), (0.5, 2, 5, 10, 16, 24, 30),
            "stand tube: it goes down through the monitor's floor, the stand and the tower's top")
    d_clip = g.CLIP_BUMP - 0.15
    x0t, x1t, _, _ = g.tube_box()
    strain, force = spring(d_clip, x1t - x0t + 1.0, g.CLIP_LEG, g.CLIP_T)
    pad = g.MON_PAD_T
    seat = g.slab(x0t + 1, x1t - 1, g.tube_box()[2] - g.TUBE_FLANGE[0] + 0.5, g.tube_box()[2] - 0.5, g.MON_Z0 + 0.3, g.MON_Z0 + pad - 0.3)
    check(strain <= MAX_STRAIN and ov(seat, back) / seat.volume > 0.95 and g.TUBE_WALL - g.TUBE_GROOVE >= 1.2 and g.CLIP_PLAY <= 0.3,
          "stand tube and clip: a thick floor under the flange, enough wall left at the grooves, the clip's legs bend a little to click",
          f"floor {pad:.0f} mm thick around the tube (MON_PAD_T), flange {g.TUBE_FLANGE[0]:.0f} mm past the tube in front and behind; tube wall "
          f"{g.TUBE_WALL:.0f} mm, {g.TUBE_WALL - g.TUBE_GROOVE:.1f} mm left at the grooves; legs bend {d_clip:.2f} mm, strain {strain * 100:.1f} %, "
          f"about {2 * force * 1.86:.0f} N to push the clip in; up/down play of the monitor on the tower {g.CLIP_PLAY} mm")
    bx0_, bx1_, by0_, by1_ = g.RIBBON_SLOT
    bore = g.slab(bx0_ + 0.1, bx1_ - 0.1, by0_ + 0.1, by1_ - 0.1, z_end - 1, z_top + 1)
    check(ov(bore, tube) < 0.01 and z_end < g.CASE_H - g.WALL - g.CLIP_T, "stand tube: its bore is the cables' way, open from the tower to the monitor",
          f"{bx1_ - bx0_:.0f} x {by1_ - by0_:.0f} mm, {z_top - z_end:.0f} mm long")


def run(v2):
    g.V2_PANEL = v2
    tag = "v2" if v2 else "v1"
    print(f"\n================ Pixel {tag} (V2_PANEL = {v2})")
    t0 = time.time()
    slivers = []
    single = g.single

    def spy(mesh, name):                                     # generate.single keeps the main body: count what it drops
        pieces = mesh.split(only_watertight=False)
        slivers.extend(f"{name} {abs(p.volume):.3f} mm3" for p in pieces if abs(p.volume) <= 1.0)
        return single(mesh, name)

    g.single = spy
    try:
        asm, prn = g.build_all()
    finally:
        g.single = single
    print(f"  built {len(prn)} print files in {time.time() - t0:.1f} s: {', '.join(prn)}")
    check(not slivers, "no slivers: every part comes out of the booleans as one piece", "; ".join(slivers[:5]))
    check(("PixelKeyboardLeds" in prn) == v2, "PixelKeyboardLeds.stl exported only in v2", f"exported: {'PixelKeyboardLeds' in prn}")

    # ---------------------------------------------------------------- printed parts against each other
    print("-- collisions")
    names = list(asm)
    bad = []
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            v = ov(asm[a], asm[b])
            if v > 0.01:
                bad.append(f"{a} x {b}: {v}")
    check(not bad, f"no overlap between the {len(names)} assembled printed parts", "; ".join(bad))

    # the Pi behind the screen, on its standoffs (the screen the designed way up, and the other way up)
    pis = mocks.pi_blocks()
    mon_parts = {k: m for k, m in asm.items() if k in ("PixelMonitorFront", "PixelMonitorBack", "PixelStand", "PixelStandTube")
                 or k.startswith("PixelPin (monitor")}
    for flip in (False, True):
        pf = mocks.pi_blocks(flip=flip)
        scr_parts = {f"screen/{k}": m for k, m in mocks.monitor_screen(flip).items() if k != "ribbon_fold"}
        no_overlap(pf, {**mon_parts, **scr_parts},
                   "Pi 4 behind the screen (ports, 25 mm heatsink, SD card, GPIO) + plugs (Stream Deck and speaker on 90 deg USB-A "
                   "adapters, mic, USB-C on a 90 deg adapter, 4 Dupont) vs bezel, CRT back and its posts, pins, stand and its tube, screen" + (" (the other way up)" if flip else ""))
    xs_, zs_, _, _ = g.SCR_PI_POSTS
    holes_w = [g.pi_world(hx, hy, -g.PI_BOARD_T) for hx, hy in g.PI_HOLES]
    posts_w = [(g.screen_box()[0] + x, g.screen_box()[1] + z) for x in xs_ for z in zs_]
    off = max(min(np.hypot(h[0] - px, h[2] - pz) for px, pz in posts_w) for h in holes_w)
    seat = abs(holes_w[0][1] - (g.y_pcb_back() + g.SCR_PI_POSTS[3]))
    check(off < 0.05 and seat < 0.01, "the Pi's 4 holes are on the screen's 4 standoffs (58 x 49 mm), its underside on their tips",
          f"worst offset {off:.2f} mm; standoffs {g.SCR_PI_POSTS[3]:.0f} mm high (SCR_PI_POSTS)")
    hw_pi, top_pi = g.back_size(pis["plug_streamdeck_adapter"].bounds[1][1])
    port_x = pis["usb2"].bounds[1][0]
    straight = hw_pi - g.WALL - port_x
    side = hw_pi - g.WALL - max(m.bounds[1][0] for k, m in pis.items() if k.startswith("plug_"))
    above = g.MON_Z0 + g.back_size(pis["plug_power_adapter"].bounds[1][1])[1] - g.WALL - pis["plug_power_adapter"].bounds[1][2]
    under = min(pis["plug_streamdeck"].bounds[0][2], pis["plug_speaker"].bounds[0][2]) - (g.MON_Z0 + g.WALL)
    check(side >= 10.0 and above >= 10.0 and under >= 5.0, "room for the plugs, on 90 deg adapters: USB to the right wall and down to the floor, USB-C under the top",
          f"{side:.0f} mm from the USB adapters to the wall, their plugs end {under:.0f} mm above the floor; {above:.0f} mm over the "
          f"USB-C adapter. Straight plugs would not do: {straight:.0f} mm from the USB ports to the wall, "
          f"{g.MON_Z0 + top_pi - g.WALL - pis['usbc'].bounds[1][2]:.0f} mm over the USB-C port (a plug and its cable need about 40)")
    # the speaker in the tower
    spk = mocks.speaker()
    case, plate = asm["PixelCase"], asm["PixelCaseBottom"]
    sx0, sx1, sy0, sy1, sz0, sz1 = g.spk_box()
    vents = g.side_vents()
    open_y = sum(max(0.0, min(y + 2.0, sy1) - max(y, sy0)) for y in vents)
    covered = min(vents) <= sy0 + 6.0 and max(vents) + 2.0 >= sy1 - 6.0 and sz1 >= 40.0
    fence = g.slab(sx0 - g.SPK_CLR - 1.0, sx0 - g.SPK_CLR - 0.5, sy0 + 20, sy1 - 20, g.PLATE_T + 1.0, g.PLATE_T + g.SPK_FENCE[1] - 1.0)
    check(ov(spk, case) < 0.01 and ov(spk, plate) < 0.01 and ov(fence, plate) / fence.volume > 0.95 and covered
          and sz1 <= g.CASE_H - g.WALL - 5.0,
          "mini USB speaker in the tower: on the bottom plate, held by its fence and 2 stops, its face behind the right side vents",
          f"{g.SPK_BOX[0]:.0f} x {g.SPK_BOX[1]:.0f} x {g.SPK_BOX[2]:.0f} mm (SPK_BOX), {g.SPK_CLR} mm of play; "
          f"{len([y for y in vents if sy0 <= y <= sy1])} vents in front of it ({open_y:.0f} mm open along its {g.SPK_BOX[0]:.0f} mm); "
          f"{g.CASE_H - g.WALL - sz1:.0f} mm free above it")
    # the power cable's way in: the notch at the bottom of the back wall, and its zip-tie anchor
    y1c = g.CASE_Y1
    probe = g.cyl_y(g.PWR_IN_X, g.PLATE_T + g.PWR_CABLE_D / 2 + 0.3, y1c - g.WALL - 0.5, y1c + 0.5, g.PWR_CABLE_D)
    lay_in = g.slab(g.PWR_IN_X - g.PWR_CABLE_D / 2, g.PWR_IN_X + g.PWR_CABLE_D / 2, y1c - g.WALL - 0.5, y1c + 0.5, -0.5, g.PLATE_T + 1.0)
    dxt, wxt, wyt, gdt = g.PWR_TIE
    tie = [g.slab(g.PWR_IN_X + s_ * dxt / 2 - 0.6, g.PWR_IN_X + s_ * dxt / 2 + 0.6, g.PWR_TIE_Y - 1.8, g.PWR_TIE_Y + 1.8, -0.5, g.PLATE_T + 0.5)
           for s_ in (-1, 1)]
    bridge = g.slab(g.PWR_IN_X - 2.0, g.PWR_IN_X + 2.0, g.PWR_TIE_Y - 1.5, g.PWR_TIE_Y + 1.5, gdt + 0.05, g.PLATE_T - 0.05)
    check(ov(probe, case) < 0.01 and ov(lay_in, case) < 0.01 and sum(ov(t_, plate) for t_ in tie) < 0.01
          and ov(bridge, plate) / bridge.volume > 0.95 and g.PLATE_T - gdt >= 1.2,
          "power cable: a notch at the bottom of the tower's back wall (open downwards: the cable is laid in), a zip-tie anchor inside",
          f"X {g.PWR_IN_X:+.0f} mm, under the engraved fan; {g.PWR_IN_W:.0f} mm wide, {g.PWR_IN_Z:.0f} mm high, for a "
          f"{g.PWR_CABLE_D:.0f} mm cable (PWR_CABLE_D); the tie's 2 slots are {g.CASE_Y1 - g.PWR_TIE_Y:.0f} mm inside, "
          f"{g.PLATE_T - gdt:.1f} mm of plate between them")
    no_pi = g.slab(-g.CASE_HW + g.WALL + 1, g.CASE_HW - g.WALL - 1, y1c - g.WALL + 0.3, y1c - 0.3, g.PWR_IN_Z + 1.0, 14.0)
    check(ov(no_pi, case) / no_pi.volume > 0.999, "the tower's back wall is whole above the notch (no more USB-C opening: the Pi is behind the screen)")

    body, keys, conn, plug = mocks.sd_module()
    base, top = asm["PixelKeyboardBase"], asm["PixelKeyboardTop"]
    check(ov(body, base) + ov(body, top) < 0.01, "Stream Deck module body vs keyboard base / top")
    check(sum(ov(k, base) + ov(k, top) for k in keys) < 0.01, "15 keys vs keyboard base / top")
    check(ov(conn, base) + ov(plug, base) < 0.01, "module USB-C connector + 90 deg plug vs keyboard base")
    check(plug.bounds[0][2] > 0.5, "90 deg plug stays above the desk", f"lowest point {plug.bounds[0][2]:.1f} mm")
    no_screws(asm)
    sd_fit_test(asm, prn)
    mount_test(prn)
    sandwich_test(prn)
    deck_body, deck_plug, _ = mocks.deck()
    tray = g.build_tray()
    check(ov(deck_body, tray) + ov(deck_plug, tray) < 0.01, "option tray vs whole Stream Deck + 90 deg plug")
    check(ov(tray, asm["PixelCase"]) < 0.01, "option tray vs case")

    if v2:
        fp = mocks.front_parts()
        bad = []
        for k, m in fp.items():
            for other, mm in [("case", asm["PixelCase"]), ("bottom", asm["PixelCaseBottom"]), ("kb base", base), ("kb top", top), ("speaker", spk)] + list(mocks.cable_bundle().items()):
                if ov(m, mm) > 0.01:
                    bad.append(f"{k} x {other}")
        for i, a in enumerate(list(fp)):
            for b in list(fp)[i + 1:]:
                if ov(fp[a], fp[b]) > 0.01:
                    bad.append(f"{a} x {b}")
        check(not bad, "v2 front parts (Turbo, RGB LED, 2 LED holders) vs case / bottom / keyboard / speaker / cables / each other",
              "; ".join(bad))
        strip = mocks.kb_led_strip()
        bar = asm["PixelKeyboardLeds"]
        check(ov(strip, base) + ov(strip, top) + ov(strip, bar) < 0.01, "v2 LED strip vs keyboard base / top / bar")
        check(ov(bar, top) + ov(bar, base) < 0.01, "v2 translucent bar vs keyboard top / base")
        check(abs(prn["PixelKeyboardLeds"].bounds[0][2]) < 0.01, "v2 bar and top stay aligned in the print files")
    else:
        case = asm["PixelCase"]
        intact = []
        for (x, z), d in [(g.PWR_XZ, g.PWR_HOLE)] + g.front_panel_holes():
            probe = g.cyl_y(x, z, g.CASE_Y0 + 0.9, g.CASE_Y0 + g.WALL - 0.1, 1.6)
            intact.append(ov(probe, case) / probe.volume)
        check(min(intact) > 0.95, "v1 front panel: buttons and LEDs are engraved, the wall is whole behind them",
              f"wall kept {min(intact) * 100:.0f} %")
        tl = []
        for u in g.KB_LED_U:
            probe = g.kb_box(u - 1.0, u + 1.0, g.KB_LED_V - 0.5, g.KB_LED_V + 0.5, 0.1, g.KB_TOP_T - 0.7)
            tl.append(ov(probe, top) / probe.volume)
        check(min(tl) > 0.95, "v1 keyboard: the 3 LED marks are engraved, no windows")
        pocket_probe = g.kb_box(g.KB_LED_U[0] - 4.0, g.KB_LED_U[-1] + 4.0, g.KB_LED_V - 5.5, g.KB_LED_V + 5.5, -3.0, -0.6)
        check(ov(pocket_probe, base) / pocket_probe.volume > 0.95, "v1 keyboard base: no LED strip pocket")

    # ---------------------------------------------------------------- monitor
    print("-- monitor and screen")
    cx, cz = g.screen_box(); z0 = g.MON_Z0; f = g.MON_F; yg = g.y_glass()
    sw, sh = g.scr_pocket()
    bezel, mback = asm["PixelMonitorFront"], asm["PixelMonitorBack"]
    mon_all = {k: m for k, m in asm.items() if k in ("PixelMonitorFront", "PixelMonitorBack", "PixelStandTube") or k.startswith("PixelPin (monitor")}
    screen_mount(mon_all, bezel, g.y_lip(), "monitor", cx, cz, posts="PixelMonitorBack")
    posts_ok(asm, prn)
    power_button_ok(asm)
    win_ok(shapely.affinity.translate(section_y(bezel, g.y_lip() - 0.3), -cx, -cz), "bezel")
    walls = dict(sides=g.BEZ_WALL, top=g.BEZ_TOP, chin=g.SCR_BOTTOM - g.SCR_CLR)
    check(min(walls.values()) >= 3.0, "bezel walls around the glass pocket", ", ".join(f"{k} {v:.2f}" for k, v in walls.items()))
    inner_hw = g.BACK_FRONT_W / 2 - g.WALL; inner_top = z0 + g.BACK_FRONT_H - g.WALL
    gap_x = inner_hw - sw / 2; gap_z = inner_top - (cz + sh / 2)
    check(gap_x >= 0.5 and gap_z >= 0.5 and g.BACK_FRONT_W / 2 <= g.BEZ_W / 2 - 1.0,
          "the CRT back's opening clears the glass pocket and its rim sits on the bezel", f"{gap_x:.2f} / {gap_z:.2f} mm")
    tg = g.back_tongues()
    c_ = g.TONGUE_CLR
    under = min(ta - (2 * c_ - g.SLOT_UP) - (cz + sh / 2) for _, ta, _, top_ in tg if top_)   # bezel left between a top slot and the glass pocket
    over = min((cz - sh / 2) - (tb + g.HOOK_ROOM) for _, _, tb, top_ in tg if not top_)   # between the pocket and a hook's slot
    below = min(ta - g.HOOK[0] - c_ - z0 for _, ta, _, top_ in tg if not top_)      # and under a hook's slot
    end = g.PIN_HOLE + g.PIN_POCKET                                                 # a pin hole's depth from the bezel's face
    floor_top = g.BEZ_TOP - end
    hidden = z0 + g.BACK_FRONT_H - max(tb + g.SLOT_UP + g.SLOT_FLARE for _, _, tb, top_ in tg if top_)
    side = min(abs(abs(x) - g.MON_BTN_X) - g.BACK_TONGUE[0] / 2 - c_ - g.BTN_POCKET_D / 2 for x, _, _, top_ in tg if not top_)
    check(under >= 1.2 and over >= 1.2 and below >= 1.2 and floor_top >= 1.2 and hidden > 0.01 and side >= 1.2,
          "the 4 slots and the 2 pin holes are inside the bezel's top wall and its chin",
          f"{under:.1f} mm of bezel between a top slot and the glass pocket; under the hooks' slots {below:.1f} mm, over them {over:.1f} mm, "
          f"{side:.1f} mm to the button's pocket; a pin hole stops {floor_top:.1f} mm above the glass pocket; the top slots are hidden behind the CRT back's wall")
    brackets = [k for k in list(prn) + list(asm) if "Bracket" in k or "Pilot" in k]
    check(not brackets, "no screws, brackets or tape needed for the screen", ", ".join(brackets))
    check("PixelScreenPowerAdapter" not in prn and "PixelScreenPowerAdapter" not in asm,
          "no faux Pi: the screen takes its 5 V from 2 Dupont wires on its white connector")

    # ---------------------------------------------------------------- cables: the slot and the lengths
    print("-- cables")
    bundle = mocks.cable_bundle()
    no_overlap(bundle, {k: asm[k] for k in ("PixelCase", "PixelStand", "PixelStandTube", "PixelStandClip", "PixelMonitorBack", "PixelMonitorFront")},
               "3 cables (power, Stream Deck, speaker) go up inside the stand tube (through the tower's top, the stand, the monitor's floor)")
    bl = list(bundle.values())
    check(all(ov(a_, b_) < 0.01 for i_, a_ in enumerate(bl) for b_ in bl[i_ + 1:]), "the 3 cables fit side by side in the slot")
    x0s, x1s, y0s, y1s = g.RIBBON_SLOT
    sw_, sd_ = x1s - x0s, y1s - y0s
    plugs = {"USB-A": g.PLUG_USB_A, "USB-C": g.PLUG_USB_C}
    check(all(a_ + 1.0 <= sw_ and b_ + 1.0 <= sd_ for a_, b_ in plugs.values()),
          "each plug goes up the tube (one after the other): Stream Deck and speaker USB-A, the power supply's USB-C",
          f"bore {sw_:.0f} x {sd_:.0f} mm; " + ", ".join(f"{k} {a_} x {b_} mm" for k, (a_, b_) in plugs.items()))
    yb = g.y_pcb_back()
    slot_top = np.array([(x0s + x1s) / 2, (y0s + y1s) / 2, z0 + 11.0])
    slot_bot = np.array([slot_top[0], slot_top[1], g.CASE_H - g.WALL - 1.0])
    length = lambda path: sum(np.linalg.norm(np.subtract(path[i_ + 1], path[i_])) for i_ in range(len(path) - 1))   # noqa: E731
    low = 8.0                                                        # on the tower's floor
    # Stream Deck: module's plug -> tunnel -> the hole in the tower's front -> slot -> the Pi's USB port
    cu, cv = g.module_uv(*g.MOD_CONN)
    p_mod = g.kb_world(cu, cv, -g.MOD_T - g.MOD_CONN_DEPTH - 4.0)
    usb = np.array(pis["plug_streamdeck"].bounds)
    p_usb = [(usb[0][0] + usb[1][0]) / 2, (usb[0][1] + usb[1][1]) / 2, usb[0][2]]     # the plug's cable end, turned down
    L_sd = length([p_mod, [g.SD_CABLE_X, p_mod[1], low], [g.SD_CABLE_X, g.CASE_Y0 + g.WALL, low], [slot_bot[0], slot_bot[1], low],
                   slot_bot, slot_top, [p_usb[0], slot_top[1], slot_top[2]], [p_usb[0], slot_top[1], p_usb[2]], p_usb])
    check(L_sd + 40.0 <= 500.0, "a 50 cm cable is long enough for the Stream Deck (a 30 cm one is not any more)",
          f"path about {L_sd:.0f} mm + 40 mm: keyboard -> tower front -> slot -> the Pi's USB port behind the screen")
    # power: the notch -> zip tie -> slot -> the 90 deg adapter on the Pi's USB-C port
    pw = np.array(pis["plug_power"].bounds)
    p_pw = [pw[0][0], (pw[0][1] + pw[1][1]) / 2, (pw[0][2] + pw[1][2]) / 2]
    L_pw = length([[g.PWR_IN_X, g.CASE_Y1, low], [g.PWR_IN_X, g.PWR_TIE_Y, low], [slot_bot[0], slot_bot[1], low], slot_bot, slot_top,
                   [p_pw[0], slot_top[1], slot_top[2]], [p_pw[0], slot_top[1], p_pw[2]], p_pw])
    check(L_pw + 60.0 <= 600.0, "the power cable: about half a metre of it is inside Pixel",
          f"path about {L_pw:.0f} mm + 60 mm from the notch to the Pi: the official supply's 1.5 m cable keeps about "
          f"{(1500 - L_pw - 60) / 1000:.1f} m outside")
    # speaker: from its place in the tower to the Pi's USB port
    sx0, sx1, sy0, sy1, sz0, sz1 = g.spk_box()
    L_spk = length([[sx0, sy0, low], [slot_bot[0], slot_bot[1], low], slot_bot, slot_top, [p_usb[0], slot_top[1], slot_top[2]],
                    [p_usb[0], slot_top[1], p_usb[2]], p_usb])
    check(L_spk + 60.0 <= g.SPK_CABLE, "the speaker's own cable reaches the Pi (the rest is coiled in the tower)",
          f"path about {L_spk:.0f} mm of its {g.SPK_CABLE:.0f} mm")
    # the screen's ribbon and its 5 V wires stay inside the monitor: connector to connector, a few centimetres
    Ls, Lws = [], []
    for flip in (False, True):
        sp = mocks.scr_spots(flip)
        dx, dz, dw = sp["dsi"][0], sp["dsi"][1], sp["dsi"][2]
        p_conn = np.array([cx + dx - sp["k"] * dw / 2, yb + 1.5, cz + dz])
        p_fold = p_conn + [-sp["k"] * 8.0, 0, 0]
        pd = np.array(g.pi_world(3.1, 27.5, 5.5, flip))
        Ls.append(length([p_conn, p_fold, [p_fold[0], pd[1] + 6.0, p_fold[2]], [pd[0], pd[1] + 6.0, pd[2]], pd]))
        px_, pz_ = sp["pwr"][0], sp["pwr"][1]
        p_plug = np.array([cx + px_, yb + g.SCR_PWR[4], cz + pz_])
        pin = np.array(g.pi_world(*g.gpio_xy(g.SCR_PWR_PINS[1]), 8.5 + g.DUPONT[1], flip))
        Lws.append(length([p_plug, [p_plug[0], pin[1], p_plug[2]], [pin[0], pin[1], p_plug[2]], pin]))
    L, Lw = max(Ls), max(Lws)
    check(L + 20.0 <= 100.0, "the screen's ribbon is short now: the Pi's DISPLAY connector is next to the screen's",
          f"path about {L:.0f} mm + 20 mm for the folds: a 10 cm ribbon is enough (no more 300 mm ribbon)")
    check(Lw + 30.0 <= 200.0, "20 cm Dupont wires are long enough (white connector -> Pi pins 4 and 6)", f"path about {Lw:.0f} mm")

    # ---------------------------------------------------------------- print files
    print("-- print files (Bambu Lab P2S, 256 mm cube)")
    total = 0.0
    rows = []
    longest = {}
    for name, m in prn.items():
        ok_fit, ext = checks.printer_fit(m)
        h = checks.mesh_health(m)
        healthy = h["watertight"] and h["winding"] and h["volume"] and h["bodies"] == 1 and h["degenerate"] == 0 and h["duplicate"] == 0
        oh = checks.overhangs(m)
        bad_oh = [r for r in oh if not r["ok"]]
        edges = []
        thin = checks.thin_walls(m, edges=edges)["z"]
        floors = checks.thin_floors(m)
        grams = g.filament_g(m)
        if name != "PixelStreamDeckTray":
            total += grams
        thin_txt = (f"thin walls in {len(thin)} layers (worst {thin[0][2]} mm2 at {thin[0][3][0]})" if thin else "no thin walls") + \
                   (f", thin floors {[(round(r['area'], 1), round(r['thickness'], 2)) for r in floors[:3]]}" if floors else ", no thin floors")
        thin_ok = (not thin and not floors) or name in THIN_OK
        bridge = max([r["span"] for r in oh if r["bridge"]], default=0.0)
        shelf = max([r["span"] for r in oh if not r["bridge"]], default=0.0)
        check(ok_fit and healthy and not bad_oh and thin_ok,
              f"{name:24s} {ext[0]:5.1f} x {ext[1]:5.1f} x {ext[2]:5.1f} mm  ~{grams:4.0f} g",
              f"{'fits' if ok_fit else 'TOO BIG'}; {'clean mesh' if healthy else h}; "
              f"{len(oh)} overhangs: bridges up to {bridge:.1f} mm between their supports, shelves up to {shelf:.1f} mm deep" if not bad_oh else
              f"overhangs needing support (bridge?, mm, centre): {[(r['bridge'], round(r['span'], 1), r['centre']) for r in bad_oh[:3]]}")
        longest[name] = (bridge, shelf)
        if thin or floors:
            print(f"        {thin_txt}" + (f"  -> accepted: {THIN_OK[name]}" if name in THIN_OK else ""))
        if edges:
            print(f"        {len(edges)} thin edges on thick material (engraving ridges, knife edges, chamfers): "
                  f"up to {max(a for _, a in edges):.1f} mm2 per layer, cosmetic")
        rows.append((name, ext, grams))
    print(f"  filament for the {tag} set (without the option tray): ~{total:.0f} g")
    worst = max(longest, key=lambda k: longest[k][0])
    deep = max(longest, key=lambda k: longest[k][1])
    check(longest[worst][0] <= 25.0 and longest[deep][1] <= 2.5, "no support anywhere: every overhang is 45 deg, a bridge between two supports, or a small shelf",
          f"longest bridge {longest[worst][0]:.1f} mm ({worst}), deepest shelf {longest[deep][1]:.1f} mm ({deep}); "
          f"limits 25 mm and 2.5 mm, measured from the edges that really hold each overhang up")

    # ---------------------------------------------------------------- stability
    print("-- stability")
    masses = []
    for name, m in asm.items():
        masses.append((g.filament_g(m), m.center_mass))
    scr = mocks.monitor_screen()
    glass = scr["glass"]
    masses.append((SCREEN_G, (glass.center_mass + scr["pcb"].center_mass) / 2))
    masses.append((PI_G, mocks.pi_blocks(False)["board"].center_mass))
    masses.append((SD_MODULE_G, body.center_mass))
    masses.append((CABLES_G, np.array([0.0, g.CASE_Y0 + g.CASE_D / 2, 20.0])))
    masses.append((SPEAKER_G, spk.center_mass))
    M = sum(mm for mm, _ in masses)
    com = sum(mm * np.asarray(c) for mm, c in masses) / M
    y_axis = max(y for _, y in g.case_feet()) + 5.0          # rear rubber feet, back edge
    tips = {}
    for label, zp in (("top of the picture", g.screen_box()[1] + g.PIC_DZ + g.PIC_H / 2), ("top of the monitor", z0 + g.BEZ_H)):
        tips[label] = M / 1000 * 9.81 * (y_axis - com[1]) / zp
    check(com[1] < y_axis, "the centre of mass is in front of the rear feet",
          f"total ~{M:.0f} g, centre of mass Y {com[1]:.0f} mm, Z {com[2]:.0f} mm; rear feet at Y {y_axis:.0f} mm")
    check(min(tips.values()) > 2.5, "a finger push does not tip Pixel over backwards",
          "; ".join(f"{v:.1f} N at the {k}" for k, v in tips.items()) + " (a tap is about 1 N)")
    mon = [asm["PixelMonitorFront"], asm["PixelMonitorBack"], glass]
    print(f"        monitor depth {asm['PixelMonitorBack'].bounds[1][1] - asm['PixelMonitorFront'].bounds[0][1]:.0f} mm, "
          f"total height {max(m.bounds[1][2] for m in mon):.0f} mm, total width {max(m.extents[0] for m in asm.values()):.0f} mm")
    return dict(total=total, rows=rows, tips=tips, com=com, mass=M, ribbon=L, wires=Lw)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--v1", action="store_true", help="only check v1")
    args = ap.parse_args()
    t = time.time()
    run(False)
    if not args.v1:
        run(True)
    g.V2_PANEL = False
    print(f"\n{'ALL CHECKS PASSED' if not FAILS else str(len(FAILS)) + ' CHECK(S) FAILED: ' + '; '.join(FAILS)}"
          f"  ({time.time() - t:.0f} s)")
    sys.exit(1 if FAILS else 0)


if __name__ == "__main__":
    main()
