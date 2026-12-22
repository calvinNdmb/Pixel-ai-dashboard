# Le réveil du Pixel de bureau

Le Pi gère les horaires, le rappel et le son. Il doit rester alimenté, avec son service Pixel actif et son horloge à l’heure. Le navigateur et le téléphone peuvent être fermés. Une alarme créée dans Horloge sur Android sonne séparément sur le téléphone. Si les deux réveils sont actifs, les deux appareils sonneront.

## Mettre à jour un Pi existant

Le correctif `Pixel-Pi-1.4.0.patch` part de la révision `908d306`. Depuis la racine du dépôt installé sur le Pi, vérifie d’abord les changements en cours, notamment dans `pixel-app/deploy/install.sh` si une autre session travaille sur le matériel.

```sh
git status --short
git apply --check /chemin/vers/Pixel-Pi-1.4.0.patch
```

Si le contrôle passe et si la nouvelle version n’est pas déjà installée, applique le correctif. Utilise le compte qui exécute Pixel sur ce Pi.

```sh
git apply /chemin/vers/Pixel-Pi-1.4.0.patch
command -v aplay || sudo apt-get install alsa-utils
timedatectl status
sudo systemctl restart "pixel@$USER"
systemctl is-active "pixel@$USER"
```

Recharge la page de Pixel sur l’écran du Pi et rouvre l’appli sur le téléphone. En cas de conflit, conserve les changements locaux et intègre le correctif dans la branche utilisée pour le matériel. L’installation complète de Pixel inclut maintenant `alsa-utils`.

## Régler et vérifier le réveil

1. Touche l’heure sur le visage de Pixel. Depuis l’appli reliée, ouvre **Ma journée → Réveil du Pi**.
2. Appuie sur **Tester le son**. Vérifie l’enceinte sélectionnée, le volume et l’heure du Pi. La démonstration `--demo` reste silencieuse.
3. Règle l’heure de semaine et celle du week-end. Sélectionne les jours voulus puis touche **Enregistrer**. Sans aucun jour sélectionné, le réveil est désactivé. C’est le réglage initial.
4. Fais un essai à deux minutes d’ici, téléphone fermé. À la sonnerie, choisis **Encore 5 min** ou **Je suis debout** sur l’écran ou le Stream Deck. Après l’essai, enregistre les horaires voulus.
5. Le prochain réveil apparaît près de l’heure. L’emploi du temps de Pixel règle ses animations de lever et de coucher indépendamment de la sonnerie.

Les réglages et le rappel sont enregistrés dans `reveil.json` dans le dossier de données de Pixel. La mélodie monte progressivement et s’arrête au bout de 15 minutes. Un Pi qui démarre avec moins de trois minutes de retard peut rattraper une sonnerie manquée.
