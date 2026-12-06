# Conso Bar

To view token use in Claude Code.

Bande au-dessus du prompt avec trois barres de consommation, aux couleurs de l'écran « Limites d'utilisation du forfait ». Elle remplace « Ribbon ».

| Barre | Source | Largeur |
| --- | --- | --- |
| 5 heures | limite `five_hour` + heure de réinitialisation | large |
| Hebdo | limite `seven_day` + jour et heure de réinitialisation | large |
| Contexte | remplissage de la fenêtre de contexte ; « Warm » en rouge à gauche du pourcentage tant que le cache est chaud | étroite |

Couleur des barres : bleu sous 80 %, ambre de 80 à 94 %, rouge à partir de 95 %.

## Commandes

- `/conso-bar lang en` : langue de la bande (`fr` par défaut, `en`, `es`, `de`, `it`, `pt`)
- `/conso-bar tz Europe/Paris` : fuseau des heures de réinitialisation (Europe/Paris par défaut)

Les lignes des plugins `ribbon` et `usage-ribbon` sont retirées de la bande.

## Installation

À l'invite d'une session Claude Code dans un terminal :

```
/plugin install conso-bar --marketplace NpuiGit/claude-conso-bar
```

Depuis un shell :

```bash
claude plugin install conso-bar --marketplace NpuiGit/claude-conso-bar
```

Dans l'application desktop, où `/plugin` ne fonctionne pas : clique sur **+** à côté du champ de saisie, puis **Plugins**, **Add marketplace** avec `NpuiGit/claude-conso-bar`, puis **Add plugin**.

## Licence

MIT, voir [LICENSE](LICENSE).
