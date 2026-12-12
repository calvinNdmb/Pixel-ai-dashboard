"""Pixel, retro edition: a beige 90s desktop PC that is really a Raspberry Pi 4.

- The "CRT monitor" holds a 7" touch screen (Freenove 7", blue-board version, 800x480, DSI) and, behind it, the
  Raspberry Pi 4, on the screen's own 4 brass standoffs (pi_world()).
- The "desktop case" (the tower) holds no board any more: the power cable comes in at the bottom of its back wall
  (a notch, PWR_IN_X) and goes up through the stand to the Pi; the Stream Deck's cable comes in through its front and
  goes up the same way; a small USB speaker stands against its right wall, behind the side vents (SPK_BOX). Its front
  panel shows engraved fake buttons and LEDs (v1) or holds real ones (v2, see V2_PANEL).
- The "keyboard" is the inner module of a Stream Deck MK.2 in a printed retro keyboard.
- The screen takes its 5 V from the Pi's GPIO with 2 Dupont wires (pins 4 and 6): no soldering anywhere.
One cable: the Pi's USB-C power.

Nothing is screwed in the printed case. What holds what:
    CRT back on the bezel        2 rigid hooks in the chin (it goes in tilted, like a battery cover), then 2 printed pins
                                 pushed in from the top of the bezel, through 2 tongues of the back
    monitor + stand + tower      one printed tube through the three (the cables go up inside it); its flange lies on the
                                 monitor's floor, a flat clip slides into its 2 grooves under the tower's top
    keyboard top on its base     4 tabs in 4 pockets, a pin through each one from the keyboard's sides
    keyboard (or tray) on tower  2 vertical T-rails on its rear face, in 2 notches of the tower's front wall
    bottom plate in the tower    a bayonet: the tower is put down over it, then pushed back; 45 deg lips hold the plate,
                                 a spring arm of the plate clicks in front of a block of the left wall
The pins are all the same (PixelPin.stl, 6 in Pixel); see the "no screws" constants.

Parts (stl/), each exported in its print orientation, no supports needed:
    PixelMonitorFront.stl        bezel; the screen sits on its lip, centred by small ribs (prints face-down)
    PixelMonitorBack.stl         tapered CRT back with vents, 4 posts on the screen's brass rings, 4 tongues (prints back-down)
    PixelStand.stl               round foot under the monitor (prints top-down)
    PixelStandTube.stl           the tube that joins monitor, stand and tower (prints lying on its side)
    PixelStandClip.stl           its clip (prints flat)
    PixelPin.stl                 the pin: print 6, and 2 more for the sandwich test (prints flat)
    PixelCase.stl                desktop case shell, with the power cable's notch at the bottom of its back (prints top-down)
    PixelCaseBottom.stl          bottom plate: the speaker's fence and stops, a zip-tie anchor for the power cable, the
                                 spring latch (prints flat)
    PixelKeyboardBase.stl        retro keyboard that holds the Stream Deck MK.2's inner module (prints upright)
    PixelKeyboardTop.stl         beige keyboard top with the 15 key holes (prints top-down)
    PixelStreamDeckTray.stl      option: low tray for a whole, unopened Stream Deck MK.2 (prints upright)
    ScreenFitTest.stl            thin frame to check the screen size before the big prints
    ScreenMountTest.stl          the bezel's glass zone cut short: window, pocket with its ribs, rim as deep as
                                 tape + glass + PCB, back open (prints face-down, quick)
    ScreenPostTest.stl           one short post with the real cup, to try on a brass ring of the screen (prints upright)
    ScreenSandwichFront.stl      the sandwich test, front: ScreenMountTest with 4 blocks like the bezel's top wall and
                                 chin (prints face-down)
    ScreenSandwichBack.stl       the sandwich test, back: an open frame with the 4 real posts and cups, the monitor's 2
                                 hooks and 2 pinned tongues. It clamps the screen like the real monitor does, and closes
                                 like it, with the Pi on the screen's back and its plugs in (prints flat, posts up)
    StreamDeckFitTest.stl        the keyboard top's key field on a short rim of the module pocket: press it on the
                                 bare Stream Deck module to check the 15 key windows before the keyboard (prints flat)
  v2 only (V2_PANEL = True):
    PixelKeyboardLeds.stl        translucent bar for the 3 keyboard LED windows (same position as the top:
                                 load both as one object in the slicer to print it in translucent filament)

    pip install trimesh manifold3d shapely mapbox_earcut numpy scipy matplotlib pillow
    python3 generate.py            # then: python3 tools/verify.py

Coordinates: X = left/right, Y = front (0) to back, Z = up. Units: mm.
Values marked [measure] are estimates (from the user's photo of the screen's back): check them on the real screen.
"""

from math import cos, radians, sin, tan
from pathlib import Path

import numpy as np
import trimesh
from shapely import affinity
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

OUT = Path(__file__).parent / "stl"

# ------------------------------------------------------------------ version
V2_PANEL = False     # False (v1): engraved fake buttons and LEDs, no wiring.
                     # True (v2): real buttons, LEDs and LED strip (holes, windows, translucent bar, strip pocket)

# ------------------------------------------------------------------ bought parts
SD_W, SD_H, SD_T = 118.0, 84.0, 25.0            # Stream Deck MK.2, stand removed
SD_ANGLE = 7.0                                  # keyboard-like tilt
SD_CLR = 0.75

# Freenove 7" touch screen, blue-board version (800 x 480, DSI): glass on the front, blue PCB on the back.
# Measured on the real screen (glass size checked with ScreenFitTest: a 166 x 100 pocket fits).
SCR_W, SCR_H = 164.5, 98.5                      # cover glass
SCR_T = 10.0                                    # glass front -> back face of the blue PCB
SCR_CLR = 1.75                                  # pocket = glass + 1.75 mm each side: 168 x 102. It was 0.75 (166 x 100), and
                                                # the screen did not go into the printed ScreenMountTest: 2 mm more both ways
SCR_PCB_T = 1.6                                 # blue PCB thickness (for the mock-up)
SCR_HOLE_IN = 6.0                               # 4 corner mounting holes: centres 6 mm from each glass edge
SCR_NUT_D, SCR_NUT_H = 5.0, 3.0                 # brass ring around each hole, sticking out of the PCB [measure]
SCR_BACK_FREE = 12.0                            # free depth behind the PCB (connectors, ribbon, wires)
SCR_BORDER = dict(left=3.0, right=7.0, top=4.0, bottom=8.0)   # black border around the picture, seen from the front
PIC_W = SCR_W - SCR_BORDER["left"] - SCR_BORDER["right"]       # picture size
PIC_H = SCR_H - SCR_BORDER["top"] - SCR_BORDER["bottom"]
PIC_DX = (SCR_BORDER["left"] - SCR_BORDER["right"]) / 2        # picture centre vs glass centre (it is off-centre)
PIC_DZ = (SCR_BORDER["bottom"] - SCR_BORDER["top"]) / 2
# The window follows the picture, not the glass: centred on it and WIN_OVER smaller on each side, so the lip hides the
# black border all around. (The symmetric window of the first test showed it: 5 mm on the right and at the bottom, a
# little at the top and on the left.) So the screen goes in one way only: picture upright, as measured.
WIN_OVER = 1.0                                  # the lip covers this much of the picture's edge (play + measuring)
WIN_W, WIN_H = PIC_W - 2 * WIN_OVER, PIC_H - 2 * WIN_OVER
WIN_R = 2.0
VIEW_DX, VIEW_DZ = PIC_DX, PIC_DZ               # window centre vs glass centre: the picture's centre
LIP_MIN = 2.0                                   # the lip over the glass (the back's posts hold the glass on it)
# Parts on the PCB's back, from the user's photo (X, Z of the centre vs the glass centre seen from the FRONT,
# size along X, along Z, height above the PCB). The screen may go in either way up (180 deg): everything behind
# the PCB is kept free except at the 4 corner holes, and verify.py checks both ways.
SCR_DSI = (-44.9, -9.8, 6.0, 26.0, 3.0)         # DSI ribbon connector; the ribbon leaves it towards -X [measure]
SCR_PWR = (-44.9, -29.8, 9.0, 8.0, 7.0)         # white 2-pin power connector + plug, wires towards -Z [measure]
SCR_SWITCH = (60.2, 46.2, 7.5, 3.5, 3.0)        # "Backlight" slide switch, next to the top edge [measure]
SCR_PI_POSTS = ([-36.2, 21.8], [16.5, -32.5], 5.0, 6.0)   # brass standoffs for a Pi: X, Z, diameter, height [measure]
# The screen sits on the bezel lip; 4 posts of the CRT back press on its 4 brass rings, so it cannot fall
# backwards. No screws in the screen, no tape, no latch.
SCR_POST_D = 9.0                                # posts: diameter (+ 2 ribs each, out to the CRT back's walls)
SCR_POST_RIB = 2.4                              # rib thickness
SCR_CUP_D, SCR_CUP_H = 5.6, 1.5                 # cup at the post's end, over the brass ring (centres it)
SCR_SQUEEZE = 0.3                               # the cup's bottom is this far into the ring's tip: the closed back
                                                # presses the glass onto the lip
TAKEUP_T = 1.0                                  # optional 1 mm felt / rubber dot in each cup, if there is play
# Optional: double-sided foam tape between the black border and the lip (TAPE_T > 0 moves the glass back).
TAPE_T = 0.0                                    # 0: the glass sits directly on the lip
TAPE_GAP, TAPE_EDGE = 0.5, 0.5                  # tape strips: this far from the window edge and from the glass edge
SCR_RIB = 0.3                                   # small ribs in the pocket walls centre the glass (0.6 was too tight on the print)
SCR_RIB_W = 3.0                                 # (they leave SCR_CLR - SCR_RIB = 1.45 mm to the measured glass)
SCR_RIBS = dict(x=[-50.0, 50.0], z=[-25.0, 25.0])   # rib positions on the top/bottom walls (X) and the sides (Z)
# ScreenMountTest: the bezel's glass zone, cut short (quick print)
SMT_LIP = 2.0                                   # lip in front of the tape (the real bezel's is FUNNEL deep)
SMT_WALL = 2.0                                  # rim around the glass pocket
SMT_MARGIN = 0.4                                # the rim is this much deeper than tape + glass + PCB

# The sandwich test (ScreenSandwichFront + ScreenSandwichBack): the screen clamped between the real window and the 4
# real posts, before printing the monitor. The back is an open frame, so that the Pi stays on the screen's back
# with everything plugged in. Its plate is SW_PLATE behind the PCB (more than SCR_BACK_FREE: nothing touches the
# PCB's parts). No screws: it closes exactly like the monitor (so this test also tries that before the big prints).
# The front has 4 blocks, 2 above the glass as thick as the bezel's top wall and 2 below, like its chin; the back has
# 4 risers that sit on them, with the monitor's tongues: 2 hooks at the bottom, 2 straight ones at the top with the
# same pins through them.
SW_PLATE, SW_PLATE_T = 16.0, 4.0                # plate: distance behind the PCB's back, thickness
SW_BAND = 14.0                                  # width of the frame around the opening (the posts are in its corners)
SW_COL_X, SW_COL_W = 30.0, 22.0                 # the 4 blocks and risers, above and below the glass: X (+ and -), width
SW_CHIN = 16.0                                  # thickness (Z) of the 2 bottom blocks (the top ones: BEZ_TOP)
SW_NOTCH = (48.0, 71.0)                         # gap in the bottom band (X0, X1): the 2 USB plugs turned down pass here

SCR_PWR_PINS = (4, 6)                           # the screen's 5 V and GND Dupont wires go on these Pi pins

PI_L, PI_W = 85.0, 56.0                         # Raspberry Pi 4 board
PI_HOLES = [(3.5, 3.5), (61.5, 3.5), (3.5, 52.5), (61.5, 52.5)]
PI_HOLE_CENTRE = (32.5, 28.0)
# GPIO header, from the official Raspberry Pi 4 Model B mechanical drawing (datasheets.raspberrypi.com,
# RP-008343-DS-1): 2 x 20 pins at 2.54 mm, centred 29 mm right of the hole at x = 3.5 and on the line of the
# holes at y = 52.5. Pins 1-2 are at the SD-card end; even pins are on the board-edge row.
GPIO_X1 = 3.5 + 29.0 - 9.5 * 2.54               # x of pins 1 and 2
GPIO_Y = 52.5
PI_BOARD_T = 1.4
# The Pi is behind the screen, on the 4 brass standoffs of the blue PCB (SCR_PI_POSTS: the Pi's own hole pattern,
# 58 x 49 mm), components to the back. Seen from the front: SD card to the left (next to the screen's ribbon
# connector), USB and Ethernet to the right, the USB-C edge up, the GPIO at the bottom. See pi_world().
# Mini USB stereo speaker (one bar, sound and power through its USB plug: "Mini External USB Stereo Speaker",
# 84 x 43 x 32 mm, 74 g, sold for the Pi by Adafruit, The Pi Hut, Kiwi Electronics...) [measure]
SPK_BOX = (84.0, 43.0, 32.0)                    # length, height, depth (its 2 drivers are on the 84 x 43 face)
SPK_CLR = 1.0                                   # play around it between the wall, the fence and the stops
SPK_CABLE = 1168.0                              # its USB cable
# Cables (diameters and plug sections, for the checks) [measure]
PWR_CABLE_D = 5.0                               # the power supply's cable
USB_CABLE_D = 4.5                               # the Stream Deck's and the speaker's cables
PLUG_USB_A, PLUG_USB_C = (16.5, 8.5), (12.5, 7.0)   # plug overmoulds: they go up the slot one after the other
# front-panel parts: engraved fakes in v1, real parts held by their own nuts in v2 (centres: X, Z). The real power
# button is on the monitor (MON_BTN): the case's power button stays an engraved decor, in v2 too.
PWR_XZ, PWR_HOLE = (76.0, 51.0), 16.2           # engraved power button with its ring (decor)
TURBO_XZ, TURBO_HOLE = (56.0, 51.0), 12.2       # 12 mm momentary button, the "Turbo" of old PCs
LED3_X, LED3_Z, LED3_HOLE = (24.0, 32.0), 51.0, 5.0   # two 3 mm LEDs in chrome holders: power, activity
LED5_XZ, LED5_HOLE = (42.0, 51.0), 8.0          # 5 mm addressable RGB LED in a chrome holder: notifications

DUPONT = (2.6, 14.0)                            # female Dupont housing on the Pi's pins: section, length

# ------------------------------------------------------------------ layout
WALL = 2.4
OVER = 0.01

# ------------------------------------------------------------------ no screws
# Nothing is screwed in the printed case. One small printed pin locks every joint that needs a lock (PixelPin.stl,
# the same one everywhere, printed flat). It has 2 prongs side by side with a bump near each tip: pushed in with a
# thumb, the bumps click into a wider part of the hole and the pin stays. It only works in shear, across its
# thickness (its strong direction); pulled out on purpose with a small flat screwdriver under its head.
PIN_W, PIN_T, PIN_L = 5.0, 3.2, 9.6             # shaft: width (the 2 prongs), thickness (= print height), length under the head
PIN_HEAD = (9.0, 1.3)                           # head: width, thickness along the shaft
PIN_SLOT = (2.0, 0.6)                           # slot between the prongs: width, where it starts under the head
PIN_BUMP = (0.4, 8.3)                           # bump on each prong: height, where it starts under the head
PIN_TIP = 0.4                                   # the tip is thinner (45 deg on both faces): it finds the second hole
PIN_CLR_W, PIN_CLR_T = 0.2, 0.3                 # a pin hole is this much wider / thicker than the shaft
PIN_POCKET = PIN_HEAD[1] + 0.1                  # depth of the head's pocket (the head sits just under the surface)
PIN_POCKET_CLR = 0.5                            # the head's pocket is this much thicker than the pin (its roof is a small bridge)
PIN_GRIP = (3.0, 6.4)                           # under the head: the first part ends at 3.0, the tongue it locks at 6.4
PIN_CAV = PIN_BUMP[1] - 0.1                     # then the hole goes on, and is wider from here (the bumps click in)
PIN_HOLE = PIN_L + 0.4                          # depth of a pin hole under the head's seat
PIN_TONGUE_T = 3.0                              # thickness of a tongue / tab locked by a pin
TONGUE_CLR = 0.2                                # play around a tongue in its slot
PIN_DRAW = 0.1                                  # a tongue's hole is this much nearer its root: the pin pulls the joint tight
assert abs(PIN_GRIP[1] - PIN_GRIP[0] - PIN_TONGUE_T - 2 * TONGUE_CLR) < 1e-9

# keyboard tray (front)
TRAY_HW, TRAY_D, TRAY_R = 68.0, 94.0, 6.0
TRAY_Z_FRONT = 9.5                              # room under the deck for a 90 deg USB-C plug
POCKET_DEPTH = 5.0
POCKET_S0 = 4.5                                 # front rim, measured along the slope

# desktop case
CASE_HW, CASE_Y0, CASE_D, CASE_H = 105.0, 94.5, 160.0, 64.0     # a bit wider than the monitor
CASE_Y1 = CASE_Y0 + CASE_D
CASE_R, CASE_CHAMFER = 4.0, 2.0
PLATE_T = 2.4
# The power cable comes in at the bottom of the back wall, under the engraved "power supply fan": a notch open
# downwards (the cable is laid in it before the bottom plate is closed, whatever its plug), then a zip tie holds
# it on the bottom plate (2 slots and a groove under the plate), then it goes up through the stand to the Pi.
PWR_IN_X = -45.0                                # X of the notch (under the fan)
PWR_IN_W, PWR_IN_Z = PWR_CABLE_D + 1.0, PLATE_T + PWR_CABLE_D + 1.6   # notch width, height of its round top
PWR_TIE_Y = CASE_Y1 - WALL - 14.0               # zip-tie anchor on the bottom plate, this far inside
PWR_TIE = (9.0, 2.0, 4.6, 1.2)                  # slot spacing (X), slot size (X, Y), groove depth under the plate
# The speaker stands on the bottom plate against the right wall, its drivers behind the side vents
SIDE_VENT_Y0, SIDE_VENT_N = CASE_Y1 - 99.0, 15  # side vents: first one, how many (6 mm pitch), on both sides
SPK_Y0 = CASE_Y1 - WALL - 14.0 - SPK_BOX[0]     # Y of the speaker's front end
SPK_FENCE = (2.0, 12.0)                         # fence and stops on the bottom plate: thickness, height
# The bottom plate locks like a bayonet, with no pin: the tower is put down over it, PLATE_SLIDE behind its place,
# then pushed back (the plate goes forward in it). The plate's bevelled edges then lie on 45 deg lips of the tower
# (one along the bottom of the front wall, 3 short ones on each side wall: nothing flexes there, so nothing can let
# go), and a spring arm cut in the plate's left edge clicks in front of a small block of the left wall: the plate
# cannot slide back until that arm is levered in.
PLATE_LIP = 1.5                                 # the lips / the bevels: 1.5 x 1.5 mm
PLATE_SLIDE = 7.0                               # how far the plate slides forward to lock
PLATE_HOOKS, PLATE_HOOK_L = (25.0, 80.0, 125.0), 6.0   # side lips: their front ends behind the front wall's inside; length
PLATE_STOP_X = 62.0                             # 2 gussets of the back wall stop the plate's rear from above (X, + and -)
LATCH_Y, LATCH_BLOCK = 41.0, (3.0, 1.6, 2.6)    # the left wall's block: behind the front wall's inside; length, depth, height
LATCH_ARM = (31.0, 2.5, 2.2)                    # the plate's spring arm: length, width, room to flex (the slit beside it)
LATCH_NOSE = (3.0, 0.2)                         # its nose: length, play to the wall
# The keyboard (or the option tray) hangs on the tower's front wall by 2 vertical T-rails on its rear face: the
# tower is lowered onto them (2 notches open at the bottom of its front wall), and the closed bottom plate, under the
# rails' heads, keeps them in.
RAIL_X, RAIL_TOP = 56.0, 16.0                   # the rails: X (+ and -), height of their top (11 mm of wall stays between
                                                # the left rail's notch and the cable's notch)
RAIL_NECK, RAIL_HEAD = 8.0, (16.0, 3.2)         # neck width (through the wall); head width and thickness (inside the tower)
RAIL_CLR = 0.3                                  # play of a rail in its notch and behind the wall
SD_CABLE_X = -33.8                              # X of the Stream Deck's USB-C port (and of the cable tunnel)

# retro keyboard around the Stream Deck MK.2's inner module
# (module dimensions: github.com/stagehacks/Stream-Deck-Module, drawing at 1:1)
KB_ANGLE = 10.0
KB_W, KB_D, KB_R = 136.0, 94.0, 6.0
KB_Z_FRONT = 17.5                               # room under the module for a 90 deg USB-C plug
KB_TOP_T = 2.0
MOD_W, MOD_H, MOD_T = 107.0, 70.0, 9.0          # module body (buttons stick out 3 mm in front)
MOD_KEY_X = [14.975 + 19.26 * i for i in range(5)]  # key centres from the module's left edge
MOD_KEY_Y = [19.195, 38.465, 57.725]                # key centres from the module's top edge
KEY_CUT, KEY_R = 17.0, 3.5                       # Elgato faceplate cutout
MOD_CONN = (19.7, 19.9)                          # USB-C on the back, from the top-left corner
MOD_CONN_DEPTH = 8.9                             # how far the connector sticks out behind the body
MOD_V0 = 16.0                                    # module's front edge, along the slope
MOD_CLR, MOD_LEDGE = 0.25, 2.5                   # the module rests on its outer 2.5 mm only
MOD_DEPTH = MOD_T + 0.3                          # pocket depth down to the ledge (+ a 0.5 mm foam strip on the ledge
                                                 # clamps the module)
SDTEST_RIM = 2.0                                 # StreamDeckFitTest: wall around the module pocket
# The top plate has 4 tabs that go down into 4 pockets of the base; a pin through each one, pushed in from the
# keyboard's side, keeps the top down (2 pins on each side).
KB_TAB_V = (20.0, 80.0)                         # the tabs: v (up the slope) of the front and rear ones
KB_TAB = (12.0, 9.5)                            # tab: width (v), depth under the top plate
KB_PIN_W = -5.0                                 # the pin's axis: this far under the top plate
# three status LEDs in the keyboard: engraved marks in v1; in v2 a 3-LED piece of WS2812B strip (144 LEDs/m, 5 V)
# under three windows filled by a small bar printed in translucent filament
KB_LED_PITCH = 1000.0 / 144                     # LED spacing on a 144 LEDs/m strip
KB_LED_U = [38.0 + KB_LED_PITCH * k for k in range(3)]
KB_LED_V = 8.0
KB_LED_WIN = (4.6, 2.0)                         # window in the top plate
KB_LED_BAR = (2 * KB_LED_PITCH + 8.6, 5.0)      # translucent bar under the plate, its bumps fill the windows
KB_LED_BAR_T = 0.8

# stand (swivel foot)
STAND_R, STAND_H, STAND_CHAMFER = 36.0, 10.0, 3.0
STAND_Y = 160.0                                 # under the monitor's centre of mass
RIBBON_SLOT = (-10.0, 10.0, STAND_Y - 2.0, STAND_Y + 9.0)   # X0, X1, Y0, Y1: the cables' way between the tower and the
                                                            # monitor (power, Stream Deck, speaker), through the stand
# The monitor, the stand and the tower are held together by one printed tube (PixelStandTube.stl: the cables' way
# is its bore). Its flange lies on the monitor's floor, inside; it goes down through the stand and the tower's top,
# and a flat printed clip (PixelStandClip.stl) is slid into its 2 grooves under the tower's top, from inside the tower.
TUBE_WALL, TUBE_CLR = 3.0, 0.25                 # tube wall (front and back, where the grooves are); play around the tube in its 3 holes
TUBE_WALL_X = 2.4                               # its side walls are thinner: the hole in the monitor's floor stays under 25 mm wide
TUBE_SAG = 0.6                                  # in the monitor's floor, the hole's front edge is a long bridge when the back
                                                # prints: it is this much further from the tube in its middle (a flat tent),
                                                # so a sagging bridge cannot pinch the tube. The corners keep TUBE_CLR
TUBE_FLANGE = (8.0, 2.6)                        # flange: how far it goes past the tube (front and back), thickness
TUBE_GROOVE = 1.5                               # depth of the 2 grooves (front and back faces)
TUBE_END = 3.5                                  # tube left under the grooves
MON_PAD_T = 5.0                                 # the monitor's floor is this thick around the tube
CLIP_T, CLIP_LEG, CLIP_BACK = 3.0, 5.0, 6.0     # the clip: thickness, width of its 2 legs, of its back
CLIP_BUMP = 0.5                                 # a bump at the end of each leg clicks behind the tube
CLIP_PLAY = 0.25                                # up/down play of the stack (monitor floor + stand + tower top) on the tube

# monitor: everything follows the screen size
MON_F = CASE_Y0 + 14.0                          # front face of the bezel
MON_Z0 = CASE_H + STAND_H                       # bottom of the monitor
SCR_BOTTOM = 25.0                               # glass bottom above the monitor's bottom (the "chin": the power button;
                                                # 25 with the 168 x 102 pocket keeps 2.2 mm between the two pockets)
BEZ_WALL, BEZ_TOP = 9.0, 13.0                   # bezel around the glass pocket: sides, top (holds the back's top pins)
FUNNEL = 5.0                                    # sunken screen: 45 deg funnel depth (the lip in front of the tape)
LIP_EDGE = 1.3                                  # the lip's straight edge at the window (no knife edge on a 2 mm lip)
BEZ_RIM = 2.0                                   # the pocket's rim stands this much behind the PCB's back
BEZ_D = FUNNEL + TAPE_T + SCR_T + BEZ_RIM
BEZ_R, BEZ_CHAMFER = 7.0, 1.5
BEZ_W = SCR_W + 2 * SCR_CLR + 2 * BEZ_WALL
BEZ_H = SCR_BOTTOM + SCR_H + SCR_CLR + BEZ_TOP
BACK_STEP = 2.0                                 # the CRT back is this much smaller than the bezel (sides, top)
BACK_TAPER_W, BACK_TAPER_H = 30.0, 20.0         # its rear end is this much narrower / lower than its front
BACK_FRONT_W, BACK_FRONT_H = BEZ_W - 2 * BACK_STEP, BEZ_H - 2 * BACK_STEP
BACK_W, BACK_H, BACK_D, BACK_R = BACK_FRONT_W - BACK_TAPER_W, BACK_FRONT_H - BACK_TAPER_H, 105.0, 8.0
# The power button, on the monitor's chin at the bottom right like an old CRT: a 12 mm momentary metal button,
# pre-wired (15 cm leads), IP65, M12 body. It replaces the engraved one. A pocket from behind leaves BTN_WALL
# of bezel in front, for its nut.
MON_BTN_X, MON_BTN_Z = 75.0, 11.5               # centre: X, height above the monitor's bottom
BTN_HOLE = 12.2
BTN_HEAD_D, BTN_HEAD_T = 14.0, 2.0              # round head with its ring, in front [measure]
BTN_BODY_D, BTN_BODY_L = 12.0, 20.0             # body behind the panel
BTN_NUT_D, BTN_NUT_T = 16.0, 2.5                # hex nut (across corners)
BTN_WALL, BTN_POCKET_D = 2.4, 19.0              # bezel left in front of the pocket, pocket diameter (room for the nut)
BTN_PINS = (5, 9)                               # its 2 wires: GPIO 3 (pin 5) and GND (pin 9), via Dupont + Wago
BTN_LEAD = 150.0                                # its leads
# The CRT back is held on the bezel, so the posts keep their place, like a battery cover: it has 4 tongues that go
# into 4 slots of the bezel's rear face. The 2 bottom ones are hooks (a tooth under their tip, behind a sill at the
# mouth of their slot, both at 45 deg and rigid: nothing flexes): the back goes in tilted, hooks first, then closes.
# The 2 top ones are straight, with a pin through each of them, pushed in from the top of the bezel: only 2 pins to
# take out to open the monitor, both within reach.
BACK_TONGUE = (16.0, 9.0)                       # tongue: width (X), length into the bezel (Y); the top ones are PIN_TONGUE_T thick
BACK_TONGUE_X = 55.0                            # X of the tongues (+ and -), top and bottom
BACK_TONGUE_ROOT = 6.0                          # the tongue goes on this far inside the back, on a block
PIN_IN = 4.5                                    # the pins' axis: this far inside the bezel's rear face
HOOK_Z, HOOK_T = 5.0, 4.5                       # the 2 bottom tongues: their underside above the monitor's bottom, thickness
HOOK = (1.5, 2.0)                               # the tooth under their tip: height, length of its flat
HOOK_ROOM = 5.0                                 # free height above them in their slots: the back tilts in and out
SLOT_FLARE = 0.35                               # the 2 top slots open by this much towards their mouth (the tongues come in on an arc)
SLOT_UP = 0.1                                   # play over a pinned tongue in its slot (2 * TONGUE_CLR - SLOT_UP under it): the
                                                # bezel hangs on these 2 tongues, so this is how far it drops
HOOK_GAP = 0.05                                 # tooth to sill, front to back, with the two parts at the same height
HOOK_TILT = 12.0                                # degrees: tilted this much or more, the back pulls straight off its hooks


# ------------------------------------------------------------------ helpers
def rrect(w, h, r, cx=0.0, cy=0.0):
    r = min(r, w / 2 - 0.01, h / 2 - 0.01)
    if r <= 0.02:
        return box(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
    return box(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2).buffer(-r).buffer(r, quad_segs=16)


def ext_xy(poly, z0, z1):
    m = trimesh.creation.extrude_polygon(poly, z1 - z0)
    m.apply_translation([0, 0, z0])
    return m


def ext_yz(poly, x0, x1):
    """Profile drawn in (Y, Z), extruded across X."""
    m = trimesh.creation.extrude_polygon(poly, x1 - x0)
    m.apply_transform(np.array([[0, 0, 1, x0], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1]], float))
    return m


def ext_xz(poly, y0, y1):
    """Profile drawn in (X, Z), extruded along Y from y0 to y1."""
    m = trimesh.creation.extrude_polygon(poly, y1 - y0)
    m.apply_transform(np.array([[1, 0, 0, 0], [0, 0, -1, y1], [0, 1, 0, 0], [0, 0, 0, 1]], float))
    return m


def slab(x0, x1, y0, y1, z0, z1):
    b = trimesh.creation.box(extents=[x1 - x0, y1 - y0, z1 - z0])
    b.apply_translation([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])
    return b


def cyl(x, y, z0, z1, d, sections=40):
    c = trimesh.creation.cylinder(radius=d / 2, height=z1 - z0, sections=sections)
    c.apply_translation([x, y, (z0 + z1) / 2])
    return c


def cyl_y(x, z, y0, y1, d, sections=40):
    c = trimesh.creation.cylinder(radius=d / 2, height=y1 - y0, sections=sections)
    c.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
    c.apply_translation([x, (y0 + y1) / 2, z])
    return c


def U(ms):
    ms = [m for m in ms if m is not None]
    return trimesh.boolean.union(ms, engine="manifold") if len(ms) > 1 else ms[0]


def D(a, *bs):
    bs = [b for b in bs if b is not None]
    return a.difference(U(bs), engine="manifold") if bs else a


def I(a, b):
    return a.intersection(b, engine="manifold")


def hull(*meshes):
    return trimesh.convex.convex_hull(np.vstack([m.vertices for m in meshes]))


def chamfer_top(core, c):
    """Minkowski sum with a cone: 45 deg chamfer on top edges, rounded vertical edges, flat bottom."""
    k = np.linspace(0, 2 * np.pi, 32, endpoint=False)
    cone = np.vstack([np.c_[c * np.cos(k), c * np.sin(k), np.zeros_like(k)], [[0, 0, c]]])
    P = core.vertices[:, None, :] + cone[None, :, :]
    return trimesh.convex.convex_hull(P.reshape(-1, 3))


def single(mesh, name):
    with np.errstate(all="ignore"):
        pieces = [p for p in mesh.split(only_watertight=False) if abs(p.volume) > 1.0]
    assert len(pieces) == 1, f"{name}: {len(pieces)} pieces"
    m = pieces[0]
    assert m.is_watertight and m.volume > 0, name
    return m


def text_poly(txt, size, x, y):
    """Bold text outline as a shapely geometry, bottom-left at (x, y)."""
    from matplotlib.font_manager import FontProperties
    from matplotlib.textpath import TextPath
    tp = TextPath((0, 0), txt, size=size, prop=FontProperties(family="DejaVu Sans", weight="bold"))
    geom = Polygon()
    for ring_ in tp.to_polygons():
        if len(ring_) >= 3:
            geom = geom.symmetric_difference(Polygon(ring_).buffer(0))
    return affinity.translate(geom, x, y)


def text_centred(txt, size, x, y, angle=0.0):
    """Bold text centred on (x, y), turned by angle (degrees, counter-clockwise)."""
    g = text_poly(txt, size, 0, 0)
    x0, y0, x1, y1 = g.bounds
    g = affinity.translate(g, -(x0 + x1) / 2, -(y0 + y1) / 2)
    return affinity.translate(affinity.rotate(g, angle, origin=(0, 0)), x, y)


def ring(cx, cy, d_out, d_in):
    return Point(cx, cy).buffer(d_out / 2, quad_segs=24).difference(Point(cx, cy).buffer(d_in / 2, quad_segs=24))


def disc(cx, cy, d):
    return Point(cx, cy).buffer(d / 2, quad_segs=24)


def parts_of(geom):
    return [g for g in getattr(geom, "geoms", [geom]) if g.area > 0.01]


def engrave_front(poly_xz, y_face, depth):
    """Engrave a shape drawn in (X, Z) into a face that looks towards -Y at y = y_face."""
    return U([ext_xz(g, y_face - 1.0, y_face + depth) for g in parts_of(poly_xz)])


def engrave_top(poly_xy, z_top, depth):
    """Engrave a shape drawn in (X, Y) into a face that looks up at z = z_top."""
    return [ext_xy(g, z_top - depth, z_top + 1.0) for g in parts_of(poly_xy)]


def filament_g(m, walls=3, line=0.42, infill=0.15, density=1.24):
    """Slicer-like estimate: 3 perimeters (and top/bottom skins) of 0.42 mm on the whole surface,
    15 % infill inside. PLA, grams."""
    v = abs(m.volume)
    shell = min(v, m.area * walls * line)
    return (shell + infill * (v - shell)) * density / 1000.0


# ------------------------------------------------------------------ the pin (no screws anywhere)
def frame(P, A, Wd):
    """A pin's place: local (x across the pin, y along it from its head's seat, z through its thickness) -> world.
    P: the seat's centre, A: the direction the pin is pushed in, Wd: the direction of its width."""
    M = np.eye(4)
    A, Wd = np.asarray(A, float), np.asarray(Wd, float)
    M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = Wd, A, np.cross(Wd, A), np.asarray(P, float)
    return M


def lbox(M, x0, x1, y0, y1, z0, z1):
    b = slab(x0, x1, y0, y1, z0, z1)
    b.apply_transform(M)
    return b


def pin_profile():
    """The pin's outline, (across, along the shaft from the head's seat): the head, 2 prongs with a bump near their
    tips, the slot between them."""
    hw, ht = PIN_HEAD
    w, L = PIN_W / 2, PIN_L
    bh, b0 = PIN_BUMP
    sl, s0 = PIN_SLOT
    flat = 0.2
    tip = w + bh - (L - (b0 + bh + flat))                          # 45 deg lead-in from the bump to the tip
    right = [(w, 0.0), (w, b0), (w + bh, b0 + bh), (w + bh, b0 + bh + flat), (tip, L)]
    body = Polygon(right + [(-x, y) for x, y in reversed(right)])
    head = rrect(hw, ht + 0.8, 0.4, 0.0, -ht / 2 + 0.4).intersection(box(-hw, -ht, hw, 0.0))   # round outer corners
    slot = box(-sl / 2, s0 + sl / 2, sl / 2, L + 1.0).union(Point(0.0, s0 + sl / 2).buffer(sl / 2, quad_segs=12))
    return body.union(head).difference(slot)


def build_pin():
    """PixelPin, as it prints (flat, 3.2 mm high): the shaft goes towards +Y, the head's seat is at Y = 0."""
    m = ext_xy(pin_profile(), 0.0, PIN_T)
    c, L, T = PIN_TIP, PIN_L, PIN_T
    cuts = [ext_yz(Polygon([(L - c - 0.5, -0.5), (L + 0.5, -0.5), (L + 0.5, c + 0.5)]), -10, 10),
            ext_yz(Polygon([(L - c - 0.5, T + 0.5), (L + 0.5, T - c - 0.5), (L + 0.5, T + 0.5)]), -10, 10)]
    return single(D(m, *cuts), "PixelPin")


def pin_at(P, A, Wd):
    """A pin in its place (see frame())."""
    m = build_pin()
    m.apply_translation([0, 0, -PIN_T / 2])
    m.apply_transform(frame(P, A, Wd))
    return m


def pin_hole(P, A, Wd, a0=0.0, a1=PIN_HOLE, head=True, cavity=True):
    """The hole of a pin (see frame()), to cut from the part it goes into: the shaft's hole from a0 to a1 under the
    head's seat, wider from PIN_CAV on (the bumps click in there), and the head's pocket with a recess on one side
    for the blade of a small flat screwdriver (to lever the pin out)."""
    M = frame(P, A, Wd)
    hw, ht = PIN_W / 2 + PIN_CLR_W / 2, PIN_T / 2 + PIN_CLR_T / 2
    cuts = [lbox(M, -hw, hw, a0, a1, -ht, ht)]
    if cavity:
        cw = PIN_W / 2 + PIN_BUMP[0] + 0.3
        cuts.append(lbox(M, -cw, cw, PIN_CAV, a1, -ht, ht))
    if head:
        pw, pt = PIN_HEAD[0] / 2 + 0.2, PIN_T / 2 + PIN_POCKET_CLR / 2
        cuts.append(lbox(M, -pw, pw, -PIN_POCKET - 2.0, 0.0, -pt, pt))
        cuts.append(lbox(M, hw - 0.1, pw + 2.6, -PIN_POCKET - 2.0, 0.9, -pt, pt))   # the blade goes under this side of the head
    return U(cuts)


def tongue_hole(P, A, Wd, root):
    """The pin's hole through a tongue (or a tab): the shaft's section, PIN_DRAW nearer the tongue's root (root: the
    direction from the tongue's tip to its root), so that the pin pulls the two parts together."""
    Pt = np.asarray(P, float) + PIN_DRAW * np.asarray(root, float)
    return pin_hole(Pt, A, Wd, a0=PIN_GRIP[0] - 0.5, a1=PIN_GRIP[1] + 0.5, head=False, cavity=False)


# ------------------------------------------------------------------ the rails behind the keyboard (and the tray)
def rail_y():
    """Y of a rail's head: (front face, rear face). It is RAIL_CLR behind the tower's front wall."""
    y = CASE_Y0 + WALL + RAIL_CLR
    return y, y + RAIL_HEAD[1]


def rear_rails(y_rear):
    """2 vertical T-rails on a rear face at Y = y_rear: a neck through the tower's front wall and a wider head inside
    the tower. They start on the bed, and their underside rises at 45 deg from the rear face (no support): the
    tower's bottom plate goes under their heads."""
    ya, yb = rail_y()
    out = []
    for s in (-1, 1):
        x = s * RAIL_X
        rail = U([slab(x - RAIL_NECK / 2, x + RAIL_NECK / 2, y_rear - 1.0, ya + OVER, 0.0, RAIL_TOP),
                  slab(x - RAIL_HEAD[0] / 2, x + RAIL_HEAD[0] / 2, ya, yb, 0.0, RAIL_TOP)])
        under = ext_yz(Polygon([(y_rear - 2.0, -2.0), (yb + 2.0, -2.0), (yb + 2.0, yb + 2.0 - y_rear)]), x - 20, x + 20)
        out.append(D(rail, under))
    return out


def rail_notches(y0, y1):
    """The notches for the rails, open at the bottom, to cut through a wall between Y = y0 and y1."""
    w = RAIL_NECK / 2 + RAIL_CLR
    return [slab(s * RAIL_X - w, s * RAIL_X + w, y0, y1, -1.0, RAIL_TOP + 0.5) for s in (-1, 1)]


# ------------------------------------------------------------------ keyboard tray
def deck_pose():
    a = radians(SD_ANGLE)
    u = np.array([cos(a), sin(a)])                 # up the slope (Y, Z)
    n = np.array([-sin(a), cos(a)])                # out of the keys
    top = lambda s: np.array([s * cos(a), TRAY_Z_FRONT + s * sin(a)])
    s0, s1 = POCKET_S0, POCKET_S0 + SD_H + 2 * SD_CLR
    floor0 = top(s0) - POCKET_DEPTH * n            # pocket floor, front end
    return dict(u=u, n=n, top=top, s0=s0, s1=s1, floor0=floor0,
                deck0=floor0 + SD_CLR * u)          # Stream Deck back-bottom corner


def build_tray():
    a = radians(SD_ANGLE)
    z_back = TRAY_Z_FRONT + TRAY_D * tan(a)
    prof = Polygon([(0, 0), (0, TRAY_Z_FRONT), (TRAY_D, z_back), (TRAY_D, 0)])
    plan = rrect(2 * TRAY_HW, TRAY_D, TRAY_R, 0, TRAY_D / 2)
    tray = I(ext_xy(plan, 0, 40), ext_yz(prof, -200, 200))
    dp = deck_pose()
    top, n = dp["top"], dp["n"]
    pk = Polygon([tuple(top(dp["s0"]) - POCKET_DEPTH * n), tuple(top(dp["s1"]) - POCKET_DEPTH * n),
                  tuple(top(dp["s1"]) + 40 * n), tuple(top(dp["s0"]) + 40 * n)])
    hw = SD_W / 2 + SD_CLR
    cuts = [ext_yz(pk, -hw, hw)]
    # pocket for the Stream Deck's USB-C plug, and a tunnel to the back into the case
    cuts.append(slab(SD_CABLE_X - 14, SD_CABLE_X + 14, 48, top(dp["s1"])[0] - 1.0, 1.6, 40))
    cuts.append(slab(SD_CABLE_X - 7, SD_CABLE_X + 7, 70, TRAY_D + 1, 3.0, 13.0))
    # rubber feet
    for x, y in ((-52, 14), (52, 14), (-52, 80), (52, 80)):
        cuts.append(cyl(x, y, -1, 1.0, 10.5))
    # 2 rails on its rear face: the tower hangs on them (no screws)
    return single(U([D(tray, *cuts), *rear_rails(TRAY_D)]), "PixelStreamDeckTray")


# ------------------------------------------------------------------ retro keyboard (Stream Deck module inside)
def kb_frame():
    """Local keyboard frame -> world: u = X, v up the slope from the front edge, w out of the top surface."""
    a = radians(KB_ANGLE)
    return np.array([[1, 0, 0, 0], [0, cos(a), -sin(a), 0], [0, sin(a), cos(a), KB_Z_FRONT], [0, 0, 0, 1]], float)


def kb_local(mesh):
    m = mesh.copy(); m.apply_transform(kb_frame()); return m


def kb_box(u0, u1, v0, v1, w0, w1):
    return kb_local(slab(u0, u1, v0, v1, w0, w1))


def kb_world(u, v, w):
    return (kb_frame() @ np.array([u, v, w, 1.0]))[:3]


def module_uv(x, y):
    """Module front-view coordinates (x from the left edge, y from the top edge) -> keyboard (u, v)."""
    return x - MOD_W / 2, MOD_V0 + MOD_H - y


def mod_pocket():
    """Module pocket in the keyboard base, (u0, u1, v0, v1): the module with MOD_CLR all around."""
    hw, c = MOD_W / 2 + MOD_CLR, MOD_CLR
    return -hw, hw, MOD_V0 - c, MOD_V0 + MOD_H + c


def kb_key_windows():
    """The 15 key windows of the keyboard top, (u, v) outlines."""
    return [rrect(KEY_CUT, KEY_CUT, KEY_R, *module_uv(x, y)) for x in MOD_KEY_X for y in MOD_KEY_Y]


def kb_top_outline():
    a = radians(KB_ANGLE)
    return rrect(KB_W, KB_D / cos(a), KB_R, 0, KB_D / cos(a) / 2)


def kb_tabs():
    """The keyboard top's 4 tabs, in the keyboard's frame: (u0, u1, v, side). Their thickness and place across the
    keyboard follow the pin: its head's seat is PIN_POCKET inside the keyboard's side, the tab is in its grip."""
    out = []
    for s in (-1, 1):
        seat = KB_W / 2 - PIN_POCKET
        ua, ub = seat - PIN_GRIP[1] + TONGUE_CLR, seat - PIN_GRIP[0] - TONGUE_CLR
        out += [(min(s * ua, s * ub), max(s * ua, s * ub), v, s) for v in KB_TAB_V]
    return out


def kb_pins():
    """The 4 pins of the keyboard top: (name, P, A, Wd), pushed in from the keyboard's sides (see frame()). Their
    thickness is vertical: that is the way the top would lift."""
    out = []
    for u0, u1, v, s in kb_tabs():
        _, y, z = kb_world((u0 + u1) / 2, v, KB_PIN_W)
        name = f"keyboard top, {'left' if s < 0 else 'right'} {'front' if v == KB_TAB_V[0] else 'rear'}"
        out.append((name, (s * (KB_W / 2 - PIN_POCKET), y, z), (-float(s), 0.0, 0.0), (0.0, 1.0, 0.0)))
    return out


def build_keyboard():
    a = radians(KB_ANGLE)
    z_back = KB_Z_FRONT + KB_D * tan(a)
    prof = Polygon([(0, 0), (0, KB_Z_FRONT), (KB_D, z_back), (KB_D, 0)])
    base = I(ext_xy(rrect(KB_W, KB_D, KB_R, 0, KB_D / 2), 0, 60), ext_yz(prof, -200, 200))
    hw, depth = MOD_W / 2 + MOD_CLR, MOD_DEPTH
    cuts = [kb_box(*mod_pocket(), -depth, 5),                                                   # module body
            kb_box(-hw + MOD_LEDGE, hw - MOD_LEDGE, MOD_V0 + MOD_LEDGE, MOD_V0 + MOD_H - MOD_LEDGE, -depth - 3.0, 1)]
    cu, cv = module_uv(*MOD_CONN)
    plug_pocket = kb_box(cu - 11, cu + 11, cv - 11, cv + 11, -40, 1)                           # USB-C + 90 deg plug
    cuts.append(I(plug_pocket, slab(-200, 200, -10, 200, 1.6, 100)))
    pocket_y = kb_world(cu, cv - 11, 0)[1]
    cuts.append(slab(SD_CABLE_X - 7, SD_CABLE_X + 7, pocket_y, KB_D + 1, 3.0, 13.0))           # cable tunnel to the case
    tw, td = KB_TAB
    c = TONGUE_CLR
    for u0, u1, v, _ in kb_tabs():                                                                # pockets for the top's 4 tabs
        cuts.append(kb_box(u0 - c, u1 + c, v - tw / 2 - 0.3, v + tw / 2 + 0.3, -td - 0.5, 1.0))
    for _, P, A, Wd in kb_pins():                                                                 # and their pins, from the sides
        cuts.append(pin_hole(P, A, Wd))
    for x, y in ((-52, 10), (52, 10), (-52, 82), (52, 82)):
        cuts.append(cyl(x, y, -1, 1.0, 10.5))
    if V2_PANEL:
        # LED strip pocket under the windows, and a tunnel for its 3 wires into the cavity under the module
        # (from there they follow the Stream Deck cable through the tunnel into the case)
        u0, u1 = KB_LED_U[0] - 4.5, KB_LED_U[-1] + 4.5
        cuts.append(kb_box(u0, u1, KB_LED_V - 6.25, KB_LED_V + 6.25, -3.5, 1))
        cuts.append(kb_box(u0, u0 + 5.0, KB_LED_V + 2.0, MOD_V0 + MOD_LEDGE + 2.0, -depth - 3.0, -2.0))
    # 2 rails on the rear face: the tower hangs on them (no screws)
    base = single(U([D(base, *cuts), *rear_rails(KB_D)]), "PixelKeyboardBase")

    # top plate, built in the local frame (w = 0 is its underside)
    top = ext_xy(kb_top_outline(), 0, KB_TOP_T)
    adds = [slab(u0, u1, v - tw / 2, v + tw / 2, -td, OVER) for u0, u1, v, _ in kb_tabs()]
    top = U([top, *adds])
    tcuts = []
    tcuts += [ext_xy(w, -1, KB_TOP_T + 1) for w in kb_key_windows()]
    to_local = np.linalg.inv(kb_frame())
    up = kb_world(0, 0, 1.0) - kb_world(0, 0, 0.0)                # towards the plate: the tabs' root
    for _, P, A, Wd in kb_pins():                                 # the pins' holes through the tabs
        h = tongue_hole(P, A, Wd, up)
        h.apply_transform(to_local)
        tcuts.append(h)
    # engraved on the top face: key-field frame, PIXEL badge (+ the three LED marks in v1)
    fu, fv = module_uv(MOD_W / 2, MOD_H / 2)
    frame = rrect(MOD_W + 4, MOD_H - 7, 3.0, 0, fv + 2.2).difference(rrect(MOD_W + 2.6, MOD_H - 8.4, 2.4, 0, fv + 2.2))
    marks = [frame, text_poly("PIXEL", 6.0, -58.0, 5.0)]
    mid = (KB_LED_U[0] + KB_LED_U[-1]) / 2
    if V2_PANEL:
        for u in KB_LED_U:                                                                      # LED windows
            tcuts.append(ext_xy(rrect(*KB_LED_WIN, 0.6, u, KB_LED_V), -1, KB_TOP_T + 1))
        tcuts.append(ext_xy(rrect(*KB_LED_BAR, 0.8, mid, KB_LED_V), -1, KB_LED_BAR_T))        # recess for the bar
    else:
        marks += [rrect(*KB_LED_WIN, 0.6, u, KB_LED_V) for u in KB_LED_U]                       # fake LEDs
    for mk in marks:
        tcuts += engrave_top(mk, KB_TOP_T, 0.6)
    top_local = single(D(top, *tcuts), "PixelKeyboardTop")
    leds_local = None
    if V2_PANEL:
        bw, bh = KB_LED_BAR
        bar = U([ext_xy(rrect(bw - 0.2, bh - 0.2, 0.7, mid, KB_LED_V), 0, KB_LED_BAR_T - 0.05)] +
                [ext_xy(rrect(KB_LED_WIN[0] - 0.2, KB_LED_WIN[1] - 0.2, 0.5, u, KB_LED_V), KB_LED_BAR_T - 0.1, KB_TOP_T) for u in KB_LED_U])
        leds_local = single(bar, "PixelKeyboardLeds")
    return base, kb_local(top_local), top_local, (kb_local(leds_local) if leds_local is not None else None), leds_local


# ------------------------------------------------------------------ desktop case
def pi_world(hx, hy, hz=0.0, flip=False):
    """Pi-board coordinates -> world (X, Y, Z): hx from the SD-card edge, hy from the USB-C edge, hz above the
    component side. The Pi is on the screen's 4 standoffs, components to the back: seen from the front, the
    SD card is on the left and the USB-C edge is up. flip: the screen the other way up (180 deg)."""
    cx, cz = screen_box()
    k = -1.0 if flip else 1.0
    xs, zs, _, h = SCR_PI_POSTS
    x_sd, z_top = min(xs) - PI_HOLES[0][0], max(zs) + PI_HOLES[0][1]
    return cx + k * (x_sd + hx), y_pcb_back() + h + PI_BOARD_T + hz, cz + k * (z_top - hy)


def spk_box():
    """The speaker in the tower: (x0, x1, y0, y1, z0, z1). It stands on the bottom plate, its face to the right wall."""
    L, H, T = SPK_BOX
    x1 = CASE_HW - WALL - PLATE_LIP - 0.5                           # the right wall's lips pass beside it when the tower comes down
    return x1 - T, x1, SPK_Y0, SPK_Y0 + L, PLATE_T, PLATE_T + H


def side_vents():
    """Y of each side vent (2 mm wide, Z 14 to 48)."""
    return [SIDE_VENT_Y0 + 6.0 * k for k in range(SIDE_VENT_N)]


def case_inner_box():
    return (-CASE_HW + WALL, CASE_HW - WALL, CASE_Y0 + WALL, CASE_Y1 - WALL)


def plate_corners():
    """Near the tower's 4 inner corners (front left, front right, rear left, rear right): the front columns, the feet."""
    x0, x1, y0, y1 = case_inner_box()
    return [(x0 + 6.6, y0 + 6.6), (x1 - 6.6, y0 + 6.6), (x0 + 6.6, y1 - 6.6), (x1 - 6.6, y1 - 6.6)]


def case_feet():
    """Rubber feet under the bottom plate, next to the columns."""
    return [(x - np.sign(x) * 1.5, y + (-10.0 if y > CASE_Y0 + CASE_D / 2 else 10.0)) for x, y in plate_corners()]


def plate_box():
    """The bottom plate in its place, (x0, x1, y0, y1): 0.2 mm inside the walls, and PLATE_SLIDE short of the back
    wall (it goes in that far back, then slides forward)."""
    x0, x1, y0, y1 = case_inner_box()
    return x0 + 0.2, x1 - 0.2, y0 + 0.2, y1 - 0.2 - PLATE_SLIDE


def plate_hooks():
    """The side walls' lips, (y0, y1) of each, on both walls."""
    y0 = CASE_Y0 + WALL
    return [(y0 + a, y0 + a + PLATE_HOOK_L) for a in PLATE_HOOKS]


def latch_block():
    """The left wall's block that the plate's spring arm clicks in front of: (x0, x1, y0, y1, z1)."""
    x0 = -CASE_HW + WALL
    y0 = CASE_Y0 + WALL + LATCH_Y
    L, d, h = LATCH_BLOCK
    return x0, x0 + d, y0, y0 + L, h


def tube_box():
    """The stand tube's outside, (x0, x1, y0, y1): the cables' way (RIBBON_SLOT) and its wall."""
    x0, x1, y0, y1 = RIBBON_SLOT
    return x0 - TUBE_WALL_X, x1 + TUBE_WALL_X, y0 - TUBE_WALL, y1 + TUBE_WALL


def tube_hole(z0, z1, sag=0.0):
    """The tube's hole through the monitor's floor, the stand and the tower's top. sag: its front edge rises to a
    flat tent, this high in its middle (see TUBE_SAG)."""
    x0, x1, y0, y1 = tube_box()
    c = TUBE_CLR
    hole = rrect(x1 - x0 + 2 * c, y1 - y0 + 2 * c, 1.5 + c, (x0 + x1) / 2, (y0 + y1) / 2)
    if sag:
        hole = hole.union(Polygon([(x0 + 1.5, y0 - c + 0.01), (x1 - 1.5, y0 - c + 0.01), ((x0 + x1) / 2, y0 - c - sag)]))
    return ext_xy(hole, z0, z1)


def tube_z():
    """Heights along the tube: (lower end, grooves' lower face, grooves' upper face, flange's underside, top)."""
    under = CASE_H - WALL                                           # underside of the tower's top: the clip is against it
    g0 = under - CLIP_T - CLIP_PLAY
    zf = MON_Z0 + MON_PAD_T
    return g0 - TUBE_END, g0, under + 0.4, zf, zf + TUBE_FLANGE[1]


def front_panel_holes():
    """v2: real holes in the case's front panel (the power button is on the monitor)."""
    return [(TURBO_XZ, TURBO_HOLE), (LED5_XZ, LED5_HOLE)] + [((x, LED3_Z), LED3_HOLE) for x in LED3_X]


def power_fake():
    """The case's engraved power button (v1 and v2: the real one is on the monitor)."""
    px, pz = PWR_XZ
    return [ring(px, pz, PWR_HOLE + 2.6, PWR_HOLE + 1.0), disc(px, pz, 9.0)]


def front_panel_fakes():
    """v1: engraved fakes of the v2 front-panel parts, at the same places."""
    (tx, tz), (lx, lz) = TURBO_XZ, LED5_XZ
    marks = power_fake() + [ring(tx, tz, TURBO_HOLE + 2.4, TURBO_HOLE + 0.8), disc(tx, tz, 6.0),   # Turbo button
             ring(lx, lz, LED5_HOLE + 1.6, LED5_HOLE), disc(lx, lz, 3.2)]                 # notification LED
    marks += [ring(x, LED3_Z, LED3_HOLE + 1.4, LED3_HOLE - 0.2) for x in LED3_X]          # power and activity LEDs
    marks += [disc(x, LED3_Z, 2.0) for x in LED3_X]
    return marks


def teardrop(x, z, d, cap=None):
    """Round hole with a small point at the bottom: the case prints upside down, so the point is the
    top of the hole on the printer and needs no support. The part's own flange hides it. cap: cut the point
    flat this far below the centre (a short bridge), so a smaller head still hides it."""
    r = d / 2
    c = Point(x, z).buffer(r, quad_segs=24)
    t = c.union(Polygon([(x - r * 0.7071, z - r * 0.7071), (x, z - r * 1.4142), (x + r * 0.7071, z - r * 0.7071)]))
    return t.intersection(box(x - d, z - cap, x + d, z + d)) if cap else t


def mon_btn():
    """X, Z of the monitor's power button, and the Y range of its body behind the bezel's front."""
    return MON_BTN_X, MON_Z0 + MON_BTN_Z, MON_F + BTN_WALL, MON_F + BTN_WALL + BTN_BODY_L


def build_case():
    c = CASE_CHAMFER
    core = ext_xy(rrect(2 * CASE_HW - 2 * c, CASE_D - 2 * c, CASE_R - c, 0, CASE_Y0 + CASE_D / 2), 0, CASE_H - c)
    shell = chamfer_top(core, c)
    x0, x1, y0, y1 = case_inner_box()
    shell = D(shell, slab(x0, x1, y0, y1, -1, CASE_H - WALL))
    adds = []
    # the bottom plate stops, from above, against 2 columns in the front corners and 2 gussets of the back wall
    for x, y in plate_corners()[:2]:
        adds.append(cyl(x, y, PLATE_T, CASE_H - WALL + OVER, 8.0))
    for s in (-1, 1):
        adds.append(ext_yz(Polygon([(y1 + 0.5, PLATE_T), (y1 - 16.0, PLATE_T), (y1 - 16.0, PLATE_T + 2.0), (y1 + 0.5, PLATE_T + 18.5)]),
                           s * PLATE_STOP_X - 4.0, s * PLATE_STOP_X + 4.0))
    # 45 deg lips at the bottom of the walls, inside: one along the front wall, 2 short ones on each side wall. The
    # bottom plate's bevelled edges slide onto them
    lip = PLATE_LIP
    adds.append(ext_yz(Polygon([(y0 - 0.5, 0.0), (y0 + lip, 0.0), (y0 - 0.5, lip + 0.5)]), x0, x1))
    for ya, yb in plate_hooks():
        adds.append(ext_xz(Polygon([(x0 - 0.5, 0.0), (x0 + lip, 0.0), (x0 - 0.5, lip + 0.5)]), ya, yb))
        adds.append(ext_xz(Polygon([(x1 + 0.5, 0.0), (x1 - lip, 0.0), (x1 + 0.5, lip + 0.5)]), ya, yb))
    # the block that the plate's spring arm clicks in front of (45 deg on top: the case prints upside down)
    bx0, bx1, by0, by1, bz = latch_block()
    adds.append(hull(slab(bx0 - 0.5, bx1, by0, by1, 0.0, bz), slab(bx0 - 0.5, bx0 - 0.49, by0, by1, bz, bz + (bx1 - bx0) + 0.5)))
    case = U([shell, *adds])

    cuts = []
    cuts.append(tube_hole(CASE_H - WALL - 1, CASE_H + 1))           # the stand tube: the cables' way up to the Pi
    # through the front wall (and its lip), all open at the bottom: the keyboard's 2 rails and the Stream Deck's cable
    cuts += rail_notches(CASE_Y0 - 1, y0 + lip + 1)
    hw = RAIL_HEAD[0] / 2 + RAIL_CLR                                 # (the lip is cut as wide as the rails' heads: they pass it)
    cuts += [slab(s * RAIL_X - hw, s * RAIL_X + hw, y0 - 0.005, y0 + lip + 1, -1.0, lip + 1.0) for s in (-1, 1)]
    cuts.append(slab(SD_CABLE_X - 7, SD_CABLE_X + 7, CASE_Y0 - 1, y0 + lip + 1, -1.0, 13.0))

    # the power cable's notch at the bottom of the back wall: open downwards, round top (the case prints upside down)
    hw, zr = PWR_IN_W / 2, PWR_IN_Z - PWR_IN_W / 2
    cuts += [slab(PWR_IN_X - hw, PWR_IN_X + hw, y1 - 1, CASE_Y1 + 1, -1, zr),
             cyl_y(PWR_IN_X, zr, y1 - 1, CASE_Y1 + 1, PWR_IN_W)]
    # "power supply fan" on the back: a circle of small holes
    for r_, n_ in ((5.0, 8), (10.0, 14), (15.0, 20)):
        for k in range(n_):
            t = 2 * np.pi * k / n_
            cuts.append(cyl_y(-45 + r_ * cos(t), 32 + r_ * sin(t), y1 - 1, CASE_Y1 + 1, 2.4, sections=12))
    # side vents (the speaker's drivers are behind the right ones)
    for s in (-1, 1):
        for y in side_vents():
            cuts.append(slab(min(s * (CASE_HW + 1), s * (CASE_HW - WALL - 1)), max(s * (CASE_HW + 1), s * (CASE_HW - WALL - 1)),
                             y, y + 2.0, 14, 48))
    # front panel: engraved CD-ROM and floppy bays; buttons and LEDs engraved (v1) or real holes (v2)
    yf = CASE_Y0
    det = [
        rrect(64, 14, 1.0, -60, 52.0).difference(rrect(62.4, 12.4, 0.6, -60, 52.0)),   # 5.25" bay outline
        rrect(56, 0.8, 0.2, -60, 51.4), rrect(7, 2.4, 0.5, -34, 47.8),                  # tray line, eject
        rrect(40, 9, 1.0, -2, 51.0).difference(rrect(38.4, 7.4, 0.6, -2, 51.0)),        # 3.5" bay outline
        rrect(28, 1.6, 0.6, -5, 51.6), rrect(4, 2, 0.5, 13, 48.6),                      # floppy slot, button
    ]
    det += front_panel_fakes() if not V2_PANEL else power_fake()
    for p in det:
        cuts.append(engrave_front(p, yf, 0.8))
    if V2_PANEL:
        for (hx, hz), d in front_panel_holes():
            cuts.append(ext_xz(teardrop(hx, hz, d), CASE_Y0 - 1, y0 + 1))
    case = D(case, *cuts)
    return single(case, "PixelCase")


def latch_parts():
    """The bottom plate's spring latch, seen from above (X, Y): (cut, nose). cut: the room for the left wall's block
    when the plate goes in and slides, the gap between the arm and the wall, and the slit beside the arm. nose: on
    the arm's free end, in front of the block when the plate is in its place. The arm is held at its rear end: a push
    that would slide the plate back pulls on it, and pulls the nose towards the wall."""
    px0, _, _, _ = plate_box()
    bx0, bx1, by0, by1, _ = latch_block()
    L, w, room = LATCH_ARM
    nl, play = LATCH_NOSE
    gap = (bx1 - px0) + 0.6                                         # arm's outer edge: clear of the block
    y_nose1 = by0 - 0.3                                             # the nose's rear face, just in front of the block
    y_free = y_nose1 - nl - 1.0                                     # the arm's free end
    y_in = by0 - PLATE_SLIDE - 0.4                                  # where the block is when the plate goes in
    way_in = box(px0 - 1.0, y_in, px0 + gap + w + room, y_free)     # the block comes down here, in front of the arm's end
    channel = box(px0 - 1.0, y_free - 0.01, px0 + gap, y_free + L)
    slit = box(px0 + gap + w, y_free - 0.01, px0 + gap + w + room, y_free + L)
    x_tip = bx0 + play                                              # the nose's outer face
    nose = Polygon([(px0 + gap + 0.01, y_nose1 - nl), (x_tip, y_nose1 - nl + (px0 + gap - x_tip)), (x_tip, y_nose1), (px0 + gap + 0.01, y_nose1)])
    return unary_union([way_in, channel, slit]), nose


def build_case_bottom():
    x0, x1, y0, y1 = plate_box()
    lip = PLATE_LIP
    plate = ext_xy(box(x0, y0, x1, y1), 0, PLATE_T)
    # the speaker's place against the right wall: a fence along it and a stop at each end
    sx0, sx1, sy0, sy1, _, _ = spk_box()
    t, h = SPK_FENCE
    c = SPK_CLR
    zf = (PLATE_T - OVER, PLATE_T + h)
    adds = [slab(sx0 - c - t, sx0 - c, sy0 + 10, sy1 - 10, *zf),                    # fence
            slab(sx0 + 2, sx0 + 18, sy0 - c - t, sy0 - c, *zf),                     # front stop
            slab(sx0 + 2, sx0 + 18, sy1 + c, sy1 + c + t, *zf)]                     # rear stop
    plate = U([plate, *adds])
    cuts = []
    # the front edge and both side edges are bevelled underneath: they lie on the tower's lips
    cuts.append(ext_yz(Polygon([(y0 - 1.0, -1.0), (y0 + lip + 1.0, -1.0), (y0 - 1.0, lip + 1.0)]), x0 - 1, x1 + 1))
    cuts.append(ext_xz(Polygon([(x0 - 1.0, -1.0), (x0 + lip + 1.0, -1.0), (x0 - 1.0, lip + 1.0)]), y0 - 1, y1 + 1))
    cuts.append(ext_xz(Polygon([(x1 + 1.0, -1.0), (x1 - lip - 1.0, -1.0), (x1 + 1.0, lip + 1.0)]), y0 - 1, y1 + 1))
    # a notch in front of each side lip: the lip comes down through it when the plate goes in, PLATE_SLIDE further back
    for ya, yb in plate_hooks():
        for xa, xb in ((x0 - 1.0, x0 + lip + 0.2), (x1 - lip - 0.2, x1 + 1.0)):
            cuts.append(slab(xa, xb, ya - PLATE_SLIDE - 0.4, yb - PLATE_SLIDE + 0.4, -1, PLATE_T + 1))
    # the spring latch in the left edge
    latch_cut, nose = latch_parts()
    cuts.append(ext_xy(latch_cut, -1, PLATE_T + 1))
    # zip-tie anchor for the power cable, just inside its notch: 2 slots through the plate, a groove under it
    dx, wx, wy, gd = PWR_TIE
    for s_ in (-1, 1):
        cuts.append(slab(PWR_IN_X + s_ * dx / 2 - wx / 2, PWR_IN_X + s_ * dx / 2 + wx / 2, PWR_TIE_Y - wy / 2, PWR_TIE_Y + wy / 2, -1, PLATE_T + 1))
    cuts.append(slab(PWR_IN_X - dx / 2 - wx / 2, PWR_IN_X + dx / 2 + wx / 2, PWR_TIE_Y - wy / 2, PWR_TIE_Y + wy / 2, -1, gd))
    for x, y in case_feet():                                         # rubber feet near the corners
        cuts.append(cyl(x, y, -1, 1.0, 10.5))
    return single(U([D(plate, *cuts), ext_xy(nose, 0, PLATE_T)]), "PixelCaseBottom")


# ------------------------------------------------------------------ stand
def build_stand():
    z0, z1 = CASE_H, CASE_H + STAND_H
    c = STAND_CHAMFER
    body = hull(cyl(0, STAND_Y, z0, z1 - c, 2 * STAND_R, sections=96),
                cyl(0, STAND_Y, z1 - c, z1, 2 * (STAND_R - c), sections=96))
    stand = D(body, cyl(0, STAND_Y, z0 - 1, z1 - WALL, 2 * (STAND_R - WALL), sections=96))
    groove = ext_xy(ring(0, STAND_Y, 2 * STAND_R + 2, 2 * STAND_R - 1.6), z0 + 3.0, z0 + 4.0)
    # a collar around the tube's hole, down to the tower's top: it carries the monitor and guides the tube
    x0, x1, y0, y1 = tube_box()
    k = TUBE_CLR + 2.4
    collar = ext_xy(rrect(x1 - x0 + 2 * k, y1 - y0 + 2 * k, 1.5 + k, (x0 + x1) / 2, (y0 + y1) / 2), z0, z1 - WALL + OVER)
    stand = U([stand, collar])
    return single(D(stand, groove, tube_hole(z0 - 1, z1 + 1)), "PixelStand")


def build_stand_tube():
    """PixelStandTube: the tube that holds the monitor on the stand and the tower. Its bore is the cables' way. The
    flange (front and back only: the tube prints lying on its side) lies on the monitor's floor, inside; the 2
    grooves under the tower's top take the clip."""
    x0, x1, y0, y1 = tube_box()
    bx0, bx1, by0, by1 = RIBBON_SLOT
    z_end, g0, g1, zf, z_top = tube_z()
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    body = ext_xy(rrect(x1 - x0, y1 - y0, 1.5, cx, cy), z_end, z_top)
    flange = slab(x0, x1, y0 - TUBE_FLANGE[0], y1 + TUBE_FLANGE[0], zf, z_top)
    cuts = [slab(bx0, bx1, by0, by1, z_end - 1, z_top + 1),
            slab(x0 - 1, x1 + 1, y0 - 1, y0 + TUBE_GROOVE, g0, g1), slab(x0 - 1, x1 + 1, y1 - TUBE_GROOVE, y1 + 1, g0, g1)]
    return single(D(U([body, flange]), *cuts), "PixelStandTube")


def clip_outline():
    """The clip, seen from above (X, Y), in its place: a U around the tube, pushed in from the left (-X). Its 2 legs
    lie in the tube's grooves; a bump at the end of each one clicks behind the tube."""
    x0, x1, y0, y1 = tube_box()
    gap = 0.15                                                       # leg to the groove's bottom
    ya, yb = y0 + TUBE_GROOVE - gap, y1 - TUBE_GROOVE + gap          # inner edges of the legs
    xa = x0 - 0.4                                                    # inner edge of the back
    xe = x1 + 0.3 + 2 * CLIP_BUMP + 1.5                              # end of the legs
    u = box(xa - CLIP_BACK, ya - CLIP_LEG, xe, yb + CLIP_LEG).difference(box(xa, ya, xe + 1, yb))
    u = u.buffer(-1.0).buffer(1.0, quad_segs=8).union(u.intersection(box(xa - 0.5, ya - 0.5, xe + 1, yb + 0.5)))  # round outside only
    b, xb = CLIP_BUMP, x1 + 0.3
    bumps = [Polygon([(xb, ya), (xb + b, ya + b), (xb + b + 0.6, ya + b), (xb + 2 * b + 0.6, ya)]),
             Polygon([(xb, yb), (xb + b, yb - b), (xb + b + 0.6, yb - b), (xb + 2 * b + 0.6, yb)])]
    tab = rrect(8.0, 14.0, 2.0, xa - CLIP_BACK - 3.0, (ya + yb) / 2)   # to pull it out
    return unary_union([u, tab, *bumps])


def build_stand_clip():
    """PixelStandClip: prints flat."""
    _, g0, _, _, _ = tube_z()
    return single(ext_xy(clip_outline(), g0, g0 + CLIP_T), "PixelStandClip")


# ------------------------------------------------------------------ screen in the monitor
def screen_box():
    """Centre of the glass (X, Z)."""
    return 0.0, MON_Z0 + SCR_BOTTOM + SCR_H / 2


def view_centre():
    cx, cz = screen_box()
    return cx + VIEW_DX, cz + VIEW_DZ


def y_lip():
    return MON_F + FUNNEL                          # back face of the lip: the tape goes here


def y_glass():
    return y_lip() + TAPE_T                        # front face of the glass


def y_pcb_back():
    return y_glass() + SCR_T                       # back face of the blue PCB


def gpio_xy(pin):
    """Centre of a GPIO pin (1..40) in Pi-board coordinates."""
    col = (pin - 1) // 2
    return GPIO_X1 + 2.54 * col, GPIO_Y + (1.27 if pin % 2 == 0 else -1.27)


# ------------------------------------------------------------------ monitor
def monitor_back_solid(inset=0.0, open_front=False):
    f, z0 = MON_F + BEZ_D, MON_Z0
    def sl(w, h, y0, y1):
        return ext_xz(rrect(w - 2 * inset, h - 2 * inset, max(1.0, BACK_R - inset), 0, z0 + h / 2), y0, y1)
    y_front = f - (1.0 if open_front else 0.0)
    return hull(sl(BACK_FRONT_W, BACK_FRONT_H, y_front, y_front + 0.01),
                sl(BACK_W, BACK_H, f + BACK_D - inset - 0.01, f + BACK_D - inset))


def back_size(y):
    """Outer half-width and height of the CRT back at depth y (it tapers linearly)."""
    t = min(max((y - (MON_F + BEZ_D)) / BACK_D, 0.0), 1.0)
    return (BACK_FRONT_W + (BACK_W - BACK_FRONT_W) * t) / 2, BACK_FRONT_H + (BACK_H - BACK_FRONT_H) * t




def cup_y():
    """Y of the post cups: (front rim, bottom). The bottom is SCR_SQUEEZE into the brass ring's tip."""
    tip = y_glass() + SCR_T + SCR_NUT_H
    return tip - SCR_SQUEEZE - SCR_CUP_H, tip - SCR_SQUEEZE


def back_tongues():
    """The CRT back's 4 tongues into the bezel: (x, z0, z1, top) with the tongue's Z range. The top ones are pinned
    from above, through the bezel's top: their height follows the pin (its head's seat is PIN_POCKET inside the
    bezel's top face, the tongue is in its grip). The bottom ones are hooks."""
    zt = MON_Z0 + BEZ_H - PIN_POCKET - PIN_GRIP[1] + TONGUE_CLR
    zb = MON_Z0 + HOOK_Z
    return [(s * BACK_TONGUE_X, zt, zt + PIN_TONGUE_T, True) for s in (-1, 1)] + [(s * BACK_TONGUE_X, zb, zb + HOOK_T, False) for s in (-1, 1)]


def mon_pins():
    """The monitor's 2 pins: (name, P, A, Wd), see frame(). Their thickness is front to back: the way the back
    would come off."""
    y = MON_F + BEZ_D - PIN_IN
    seat = MON_Z0 + BEZ_H - PIN_POCKET
    return [(f"monitor, top {'left' if x < 0 else 'right'}", (x, y, seat), (0.0, 0.0, -1.0), (1.0, 0.0, 0.0))
            for x, _, _, top in back_tongues() if top]


def pin_slot(x, yr, z0):
    """The slot of a pinned tongue (its underside at Z = z0, the joint's plane at Y = yr), to cut from the part in
    front: TONGUE_CLR on both sides, SLOT_UP over it and the rest of 2 * TONGUE_CLR under it (the part in front hangs
    on these tongues: it must not drop much, or its hooks would let the back come back). The ceiling opens by
    SLOT_FLARE towards the mouth, because the tongue comes in on an arc when the back closes on its hooks."""
    tw, tl = BACK_TONGUE
    c = TONGUE_CLR
    za, zb = z0 - (2 * c - SLOT_UP), z0 + PIN_TONGUE_T + SLOT_UP
    prof = Polygon([(yr + 0.5, za), (yr - tl - 0.5, za), (yr - tl - 0.5, zb), (yr, zb + SLOT_FLARE), (yr + 0.5, zb + SLOT_FLARE)])
    return ext_yz(prof, x - tw / 2 - c, x + tw / 2 + c)


def hook_tooth(x, yr, z0):
    """The tooth under the tip of a hook tongue (the tongue's underside at Z = z0, the joint's plane at Y = yr): its
    rear face rises at 45 deg."""
    e, flat = HOOK
    y_tip = yr - BACK_TONGUE[1]
    prof = Polygon([(y_tip, z0 + 0.01), (y_tip, z0 - e), (y_tip + flat, z0 - e), (y_tip + flat + e + 0.01, z0 + 0.01)])
    return ext_yz(prof, x - BACK_TONGUE[0] / 2, x + BACK_TONGUE[0] / 2)


def hook_slot(x, yr, z0):
    """The slot of a hook tongue, to cut from the part in front: HOOK_ROOM free above the tongue (it goes in tilted),
    and a sill at its mouth that the tooth hooks behind (45 deg, like the tooth's rear face). The tooth is HOOK_GAP from
    the sill, plus what the part in front drops when it hangs on the pinned tongues (SLOT_UP)."""
    e, flat = HOOK
    tw, tl = BACK_TONGUE
    c = TONGUE_CLR
    zs, zc = z0 - c, z0 + HOOK_T + HOOK_ROOM                        # the sill's top, the ceiling
    ys = yr - tl + flat + e - (c - HOOK_GAP)                        # where the sill's inner face starts
    prof = Polygon([(yr + 0.5, zs), (ys, zs), (ys - e, zs - e), (yr - tl - 0.5, zs - e), (yr - tl - 0.5, zc), (yr + 0.5, zc)])
    return ext_yz(prof, x - tw / 2 - c, x + tw / 2 + c)


def pin_places():
    """Every pin of the assembled Pixel: (name, P, A, Wd)."""
    return mon_pins() + kb_pins()


def build_monitor():
    f, z0 = MON_F, MON_Z0
    cx, cz = screen_box()
    vx, vz = view_centre()
    # ---------- bezel (solid, printed face-down)
    front = hull(ext_xz(rrect(BEZ_W - 2 * BEZ_CHAMFER, BEZ_H - 2 * BEZ_CHAMFER, BEZ_R - BEZ_CHAMFER, 0, z0 + BEZ_H / 2), f, f + 0.01),
                 ext_xz(rrect(BEZ_W, BEZ_H, BEZ_R, 0, z0 + BEZ_H / 2), f + BEZ_CHAMFER, f + BEZ_D))
    sw, sh = scr_pocket()
    cuts = [pocket_cut(cx, cz, f + FUNNEL, f + BEZ_D + 1)]                                     # glass pocket + ribs
    fs = FUNNEL - LIP_EDGE                                          # 45 deg funnel, then a straight edge at the glass
    funnel = hull(ext_xz(rrect(WIN_W, WIN_H, WIN_R, vx, vz), f + fs - 0.01, f + fs + 0.01),
                  ext_xz(rrect(WIN_W + 2 * fs, WIN_H + 2 * fs, WIN_R + fs * 0.5, vx, vz), f - 0.01, f + 0.01))
    cuts += [funnel, ext_xz(rrect(WIN_W, WIN_H, WIN_R, vx, vz), f + fs - 0.02, f + FUNNEL + 0.5)]
    # 4 slots for the back's tongues: at the top, 2 straight ones with a pin hole across each (from the bezel's top);
    # in the chin, 2 with a sill for the hooks
    tw, tl = BACK_TONGUE
    c = TONGUE_CLR
    for x, ta, tb, top in back_tongues():
        cuts.append(pin_slot(x, f + BEZ_D, ta) if top else hook_slot(x, f + BEZ_D, ta))
    for _, P, A, Wd in mon_pins():
        cuts.append(pin_hole(P, A, Wd))
    # engraved controls under the screen: badge, knobs, LED, power button
    # and the real power button at the bottom right, in a pocket from behind (BTN_WALL left for its nut)
    bx, bz, _, _ = mon_btn()
    zc = bz
    det = [text_poly("PIXEL", 7.0, -78.0, zc - 3.3), ring(38, zc, 4.6, 3.0), ring(46, zc, 4.6, 3.0), ring(54, zc, 4.6, 3.0),
           rrect(5.0, 1.8, 0.6, 63.5, zc), ring(bx, bz, BTN_HEAD_D + 3.0, BTN_HEAD_D + 1.6)]
    for p in det:
        cuts.append(engrave_front(p, f, 0.7))
    cuts += [cyl_y(bx, bz, f - 1, f + BTN_WALL + 0.01, BTN_HOLE, sections=48),
             cyl_y(bx, bz, f + BTN_WALL, f + BEZ_D + 1, BTN_POCKET_D, sections=48)]
    bezel = single(D(front, *cuts), "PixelMonitorFront")

    # ---------- tapered CRT back (shell, printed back-down)
    back = D(monitor_back_solid(), monitor_back_solid(WALL, open_front=True))
    adds = []
    # the floor is thicker around the stand tube: its flange lies on this pad
    # (the pad ends in a 45 deg ramp so it prints without support)
    tx0, tx1, ty0, ty1 = tube_box()
    px0, px1, py0, py1 = tx0 - 11.0, tx1 + 11.0, ty0 - TUBE_FLANGE[0] - 3.0, ty1 + TUBE_FLANGE[0] + 3.0
    adds.append(hull(slab(px0, px1, py0, py1, z0 + 0.5, z0 + MON_PAD_T),
                     slab(px0, px1, py1, py1 + MON_PAD_T - 1.0, z0 + 0.5, z0 + 1.0)))
    # 4 tongues reaching into the bezel, each one on a block of the top wall / of the floor (45 deg behind: no support)
    yr = f + BEZ_D
    for x, ta, tb, top in back_tongues():
        xa, xb = x - tw / 2, x + tw / 2
        za, zb = (ta, z0 + BACK_FRONT_H - 0.2) if top else (z0 + 0.5, tb)   # the block goes into the wall
        h = zb - za
        adds.append(slab(xa, xb, yr - tl, yr + BACK_TONGUE_ROOT, ta, tb))
        if not top:
            adds.append(hook_tooth(x, yr, ta))
        far = slab(xa, xb, yr + BACK_TONGUE_ROOT + h - 0.01, yr + BACK_TONGUE_ROOT + h, zb - 0.01, zb) if top else \
            slab(xa, xb, yr + BACK_TONGUE_ROOT + h - 0.01, yr + BACK_TONGUE_ROOT + h, za, za + 0.01)
        adds.append(hull(slab(xa, xb, yr, yr + BACK_TONGUE_ROOT, za, zb), far))
    # 4 posts on the screen's brass rings, each with 2 ribs out to the side wall and to the top wall / the floor
    # (everything outside the back's outer shape is cut off below, so they merge into the walls)
    c0, _ = cup_y()
    y_end = f + BEZ_D + BACK_D - 0.37                              # (not on the back's rear face)
    for px, pz in scr_holes(cx, cz):
        sx, sz = np.sign(px - cx), np.sign(pz - cz)
        r = SCR_POST_RIB / 2
        adds.append(cyl_y(px, pz, c0, y_end, SCR_POST_D))
        adds.append(slab(min(px, px + sx * 40), max(px, px + sx * 40), f + BEZ_D + 0.53, y_end, pz - r, pz + r))
        y_rib = f + BEZ_D + 0.57 if sz > 0 else mon_btn()[3] + 5.0      # the lower ones leave room for the button
        adds.append(slab(px - r, px + r, y_rib, y_end, min(pz, pz + sz * 80), max(pz, pz + sz * 80)))
    y_clip = f + BEZ_D - tl - 1.0                                 # the tongues reach into the bezel
    back = I(U([back, *adds]), U([monitor_back_solid(), slab(-300, 300, y_clip, f + BEZ_D + 0.01, -10, 400)]))
    bcuts = []
    bcuts.append(tube_hole(z0 - 1, z0 + MON_PAD_T + 1, TUBE_SAG))  # the stand tube: the cables from the tower, up to the Pi
    for _, P, A, Wd in mon_pins():                                 # the pins' holes through the tongues
        bcuts.append(tongue_hole(P, A, Wd, (0.0, 1.0, 0.0)))
    c0, c1 = cup_y()
    for px, pz in scr_holes(cx, cz):                                # the cups over the brass rings
        bcuts.append(cyl_y(px, pz, c0 - 1, c1, SCR_CUP_D))
    # perforated grilles on both sides and on top
    cols_y = [f + BEZ_D + 34 + 9 * j for j in range(7)]
    for y in cols_y:
        hw0, h0 = back_size(y)
        hw1, h1 = back_size(y + 6.0)
        for s in (-1, 1):
            xa, xb = hw1 - WALL - 0.6, hw0 + 1.0
            for i in range(8):
                z = z0 + 34 + 8 * i                                 # above the lower posts
                bcuts.append(slab(min(s * xa, s * xb), max(s * xa, s * xb), y, y + 6.0, z, z + 2.2))
        for i in range(15):
            x = -42 + 6 * i
            bcuts.append(slab(x - 1.1, x + 1.1, y, y + 6.0, z0 + h1 - WALL - 0.6, z0 + h0 + 1.0))
    back = single(D(back, *bcuts), "PixelMonitorBack")
    return bezel, back


def build_fit_test():
    """Thin frame with the glass pocket and the window: the screen must drop in, the picture must fill the window."""
    sw, sh = scr_pocket()
    frame = rrect(sw + 6, sh + 6, 3.0).difference(rrect(sw, sh, 0.5))
    lipf = rrect(sw + 6, sh + 6, 3.0).difference(rrect(WIN_W, WIN_H, WIN_R, VIEW_DX, VIEW_DZ))
    return single(U([ext_xy(lipf, 0, 2.0), ext_xy(frame, 2.0 - OVER, 6.0)]), "ScreenFitTest")


# ------------------------------------------------------------------ screen mounting (blue-board screen, taped)
# Local screen frame: (cx, cz) = glass centre seen from the front. The lip's back face (where the tape goes) is
# at Y = y_lip; the glass's front face is TAPE_T behind it.
def scr_pocket():
    return SCR_W + 2 * SCR_CLR, SCR_H + 2 * SCR_CLR


def scr_holes(cx=0.0, cz=0.0):
    """Centres of the 4 corner holes (brass rings), seen from the front."""
    hx, hz = SCR_W / 2 - SCR_HOLE_IN, SCR_H / 2 - SCR_HOLE_IN
    return [(cx + sx * hx, cz + sz * hz) for sx in (-1, 1) for sz in (-1, 1)]


def scr_ribs(cx=0.0, cz=0.0):
    """Centring ribs on the pocket walls, (X, Z) outlines: SCR_RIB into the pocket, 0.5 mm into the wall."""
    pw, ph = scr_pocket()
    out = []
    for x in SCR_RIBS["x"]:
        for s in (-1, 1):
            z0, z1 = s * (ph / 2 - SCR_RIB), s * (ph / 2 + 0.5)
            out.append(box(cx + x - SCR_RIB_W / 2, cz + min(z0, z1), cx + x + SCR_RIB_W / 2, cz + max(z0, z1)))
    for z in SCR_RIBS["z"]:
        for s in (-1, 1):
            x0, x1 = s * (pw / 2 - SCR_RIB), s * (pw / 2 + 0.5)
            out.append(box(cx + min(x0, x1), cz + z - SCR_RIB_W / 2, cx + max(x0, x1), cz + z + SCR_RIB_W / 2))
    return out


def pocket_cut(cx, cz, y0, y1):
    """The glass pocket with its centring ribs, from y0 to y1."""
    pw, ph = scr_pocket()
    return ext_xz(rrect(pw, ph, 0.5, cx, cz).difference(unary_union(scr_ribs(cx, cz))), y0, y1)


def tape_strips(cx=0.0, cz=0.0):
    """Double-sided tape on the lip, (X, Z) outlines: on the glass's black border only, TAPE_GAP outside the window
    and TAPE_EDGE inside the glass edge. A long strip on each side, a short narrow one at the top and the bottom."""
    xw, zw = WIN_W / 2 + TAPE_GAP, WIN_H / 2 + TAPE_GAP
    xg, zg = SCR_W / 2 - TAPE_EDGE, SCR_H / 2 - TAPE_EDGE
    vx, vz = cx + VIEW_DX, cz + VIEW_DZ
    sides = [box(vx + xw, cz - zg, cx + xg, cz + zg), box(cx - xg, cz - zg, vx - xw, cz + zg)]
    ends = [box(vx - xw, vz + zw, vx + xw, cz + zg), box(vx - xw, cz - zg, vx + xw, vz - zw)]
    return sides + ends


def tape_widths():
    """Width of the side strips and of the top / bottom strips."""
    s, _, e, _ = tape_strips()
    return s.bounds[2] - s.bounds[0], e.bounds[3] - e.bounds[1]


def build_mount_test():
    """ScreenMountTest, in the local screen frame (glass centre at X = Z = 0, lip's back face at Y = 0): the bezel's
    glass zone cut short. A thin lip with the real window, and the real pocket (with its centring ribs) in a rim
    SMT_MARGIN deeper than tape + glass + PCB. Everything behind the PCB is open."""
    pw, ph = scr_pocket()
    outer = rrect(pw + 2 * SMT_WALL, ph + 2 * SMT_WALL, SMT_WALL + 0.5)
    lip = ext_xz(outer.difference(rrect(WIN_W, WIN_H, WIN_R, VIEW_DX, VIEW_DZ)), -SMT_LIP, 0.0)
    rim = D(ext_xz(outer, -OVER, TAPE_T + SCR_T + SMT_MARGIN), pocket_cut(0.0, 0.0, -1.0, TAPE_T + SCR_T + SMT_MARGIN + 1))
    band = ((VIEW_DZ - WIN_H / 2) - (ph / 2 + SMT_WALL)) / 2           # middle of the lip's bottom band
    cut = engrave_front(text_centred("TEST ECRAN", 3.6, 0, band), -SMT_LIP, 0.6)
    return single(D(U([lip, rim]), cut), "ScreenMountTest")


def sw_joint():
    """The sandwich test's joint, in the local screen frame: (Y of its plane, Z of the top blocks' outer face, Z of the
    bottom blocks' outer face). The plane is BEZ_RIM behind the PCB, like the bezel's rear face."""
    _, ph = scr_pocket()
    return TAPE_T + SCR_T + BEZ_RIM, ph / 2 + BEZ_TOP, -(ph / 2 + SW_CHIN)


def sw_tongues():
    """The sandwich back's 4 tongues, in the local screen frame: (x, z0, z1, top), like back_tongues()."""
    _, z_top, z_bot = sw_joint()
    zt = z_top - PIN_POCKET - PIN_GRIP[1] + TONGUE_CLR
    zb = z_bot + HOOK_Z
    return [(s * SW_COL_X, zt, zt + PIN_TONGUE_T, True) for s in (-1, 1)] + [(s * SW_COL_X, zb, zb + HOOK_T, False) for s in (-1, 1)]


def sw_pins():
    """The sandwich test's 2 pins, in the local screen frame: (name, P, A, Wd), see frame()."""
    yj, z_top, _ = sw_joint()
    return [(f"sandwich test, top {'left' if x < 0 else 'right'}", (x, yj - PIN_IN, z_top - PIN_POCKET), (0.0, 0.0, -1.0), (1.0, 0.0, 0.0))
            for x, _, _, top in sw_tongues() if top]


def build_sandwich_test():
    """The sandwich test, in the local screen frame (glass centre at X = Z = 0, lip's back face at Y = 0): (front, back).
    front: ScreenMountTest plus 4 blocks, 2 above the glass (the bezel's top wall: a slot and a pin hole each) and 2
    below (its chin: a slot with a sill for a hook each).
    back: a flat open frame with the 4 real posts and cups on the screen's brass rings (the same squeeze as in the
    monitor), on 4 risers that sit on the blocks and carry the tongues. Everything behind the PCB stays free and
    reachable: the Pi on its standoffs, its plugs (a gap in the bottom band lets the 2 USB plugs through), the ribbon,
    the wires."""
    pw, ph = scr_pocket()
    yp = TAPE_T + SCR_T + SW_PLATE                                    # the plate's front face
    yj, z_top, z_bot = sw_joint()
    tw, tl = BACK_TONGUE
    hw = SW_COL_W / 2
    blocks, cuts_f, risers, tongues = [], [], [], []
    for x, ta, tb, top in sw_tongues():
        blocks.append(slab(x - hw, x + hw, -SMT_LIP, yj, ph / 2, z_top) if top else slab(x - hw, x + hw, -SMT_LIP, yj, z_bot, -ph / 2))
        cuts_f.append(pin_slot(x, yj, ta) if top else hook_slot(x, yj, ta))
        za, zb = (ta - 1.0, z_top) if top else (z_bot, tb + 1.0)     # the riser: from under the tongue to the outer face
        risers.append(slab(x - hw, x + hw, yj, yp + OVER, za, zb))
        tongues.append(slab(x - tw / 2, x + tw / 2, yj - tl, yj + OVER, ta, tb))
        if not top:
            tongues.append(hook_tooth(x, yj, ta))
    cuts_f += [pin_hole(P, A, Wd) for _, P, A, Wd in sw_pins()]
    front = D(U([build_mount_test(), *blocks]), *cuts_f)
    outer = rrect(pw + 2 * SMT_WALL, ph + 2 * SMT_WALL, SMT_WALL + 0.5)
    ears = [box(x - hw, ph / 2, x + hw, z_top) if top else box(x - hw, z_bot, x + hw, -ph / 2) for x, _, _, top in sw_tongues()]
    hole = rrect(pw - 2 * SW_BAND, ph - 2 * SW_BAND, 4.0)
    notch = box(SW_NOTCH[0], -ph, SW_NOTCH[1], 0.0)
    plate = ext_xz(unary_union([outer, *ears]).difference(hole).difference(notch), yp, yp + SW_PLATE_T)
    tip = TAPE_T + SCR_T + SCR_NUT_H
    c0, c1 = tip - SCR_SQUEEZE - SCR_CUP_H, tip - SCR_SQUEEZE         # the cups: as cup_y(), in the local frame
    posts = [cyl_y(x, z, c0, yp + OVER, SCR_POST_D) for x, z in scr_holes()]
    cuts = [cyl_y(x, z, c0 - 1.0, c1, SCR_CUP_D) for x, z in scr_holes()]
    cuts += [tongue_hole(P, A, Wd, (0.0, 1.0, 0.0)) for _, P, A, Wd in sw_pins()]
    mark = affinity.scale(text_centred("HAUT", 5.0, 0, ph / 2 + SMT_WALL - SW_BAND / 2 - 1.0), xfact=-1.0, origin=(0, 0))
    cuts += [ext_xz(g_, yp + SW_PLATE_T - 0.6, yp + SW_PLATE_T + 1.0) for g_ in parts_of(mark)]   # read from behind
    back = D(U([plate, *risers, *tongues, *posts]), *cuts)
    return single(front, "ScreenSandwichFront"), single(back, "ScreenSandwichBack")


def build_post_test():
    """ScreenPostTest (prints upright): a short post with the real cup, to try on a brass ring of the screen."""
    h, t = 10.0, 1.6
    body = U([cyl(0, 0, 0, t, 16.0, sections=48), cyl(0, 0, t - OVER, h, SCR_POST_D, sections=48)])
    return single(D(body, cyl(0, 0, h - SCR_CUP_H, h + 1, SCR_CUP_D, sections=48)), "ScreenPostTest")


def build_sd_fit_test():
    """Stream Deck fit test, in the keyboard's local frame (w = 0 is the top plate's underside): the keyboard top's
    plate cropped to the module pocket, with the same 15 key windows, on a rim of the base's module pocket down to
    the ledge. Pressed onto the bare module, the keys must pass freely and the module must drop in to the rim's edge."""
    u0, u1, v0, v1 = mod_pocket()
    pocket = box(u0, v0, u1, v1)
    outer = rrect(u1 - u0 + 2 * SDTEST_RIM, v1 - v0 + 2 * SDTEST_RIM, SDTEST_RIM + 1.0, (u0 + u1) / 2, (v0 + v1) / 2)
    plate = ext_xy(outer, 0, KB_TOP_T)
    rim = ext_xy(outer.difference(pocket), -MOD_DEPTH, OVER)
    cuts = [ext_xy(w, -1, KB_TOP_T + 1) for w in kb_key_windows()]
    v_win = max(w.bounds[3] for w in kb_key_windows())           # label in the free band behind the top key row
    size = min(4.0, (v1 + SDTEST_RIM - v_win) - 2.5)
    cuts += engrave_top(text_centred("SD TEST", size, 0, (v_win + v1 + SDTEST_RIM) / 2), KB_TOP_T, 0.6)
    return single(D(U([plate, rim]), *cuts), "StreamDeckFitTest")


# ------------------------------------------------------------------ print poses
def pose_matrix(m, kind):
    rot = {"upright": None, "top_down": (np.pi, [1, 0, 0]), "face_down": (np.pi / 2, [1, 0, 0]),
           "back_down": (-np.pi / 2, [1, 0, 0]), "side": (-np.pi / 2, [0, 1, 0])}[kind]
    R = trimesh.transformations.rotation_matrix(*rot) if rot else np.eye(4)
    mm = m.copy(); mm.apply_transform(R)
    return trimesh.transformations.translation_matrix([-mm.centroid[0], -mm.centroid[1], -mm.bounds[0][2]]) @ R


def pose(m, kind, like=None):
    """Print orientation. like=other part: use that part's transform (multi-material parts stay aligned)."""
    mm = m.copy(); mm.apply_transform(pose_matrix(like if like is not None else m, kind))
    return mm


def build_all():
    tray, case, plate, stand = build_tray(), build_case(), build_case_bottom(), build_stand()
    tube, clip = build_stand_tube(), build_stand_clip()
    bezel, back = build_monitor()
    kb_base, kb_top, kb_top_local, kb_leds, kb_leds_local = build_keyboard()
    assembled = dict(PixelKeyboardBase=kb_base, PixelKeyboardTop=kb_top, PixelCase=case, PixelCaseBottom=plate,
                     PixelStand=stand, PixelStandTube=tube, PixelStandClip=clip, PixelMonitorFront=bezel, PixelMonitorBack=back)
    for name, P, A, Wd in pin_places():                           # the pins, each in its place
        assembled[f"PixelPin ({name})"] = pin_at(P, A, Wd)
    printable = {
        "PixelMonitorFront": pose(bezel, "face_down"), "PixelMonitorBack": pose(back, "back_down"),
        "PixelStand": pose(stand, "top_down"), "PixelStandTube": pose(tube, "side"), "PixelStandClip": pose(clip, "upright"),
        "PixelCase": pose(case, "top_down"),
        "PixelCaseBottom": pose(plate, "upright"), "PixelKeyboardBase": pose(kb_base, "upright"),
        "PixelKeyboardTop": pose(kb_top_local, "top_down"),
        "PixelPin": pose(build_pin(), "upright"),
        "PixelStreamDeckTray": pose(tray, "upright"),
        "ScreenFitTest": build_fit_test(),
        "ScreenMountTest": pose(build_mount_test(), "face_down"),
        "ScreenPostTest": build_post_test(),
        "ScreenSandwichFront": pose(build_sandwich_test()[0], "face_down"),
        "ScreenSandwichBack": pose(build_sandwich_test()[1], "back_down"),
        "StreamDeckFitTest": pose(build_sd_fit_test(), "top_down"),
    }
    if V2_PANEL:
        assembled["PixelKeyboardLeds"] = kb_leds
        printable["PixelKeyboardLeds"] = pose(kb_leds_local, "top_down", like=kb_top_local)
    return assembled, printable


def main():
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob("*.stl"):                                 # no stale parts from the other version
        old.unlink()
    _, printable = build_all()
    total = 0.0
    print(f"Pixel {'v2' if V2_PANEL else 'v1'}  (V2_PANEL = {V2_PANEL})")
    for name, m in printable.items():
        m.export(OUT / f"{name}.stl")
        w, d, h = m.extents
        grams = filament_g(m)
        if name != "PixelStreamDeckTray":                         # the tray replaces the keyboard
            total += grams
        print(f"  {name:24s} {w:6.1f} x {d:6.1f} x {h:5.1f} mm   ~{grams:4.0f} g")
    print(f"  filament for the set (without the option tray): ~{total:.0f} g")


if __name__ == "__main__":
    main()
