# Eddaheim Character Art

Character art is layered so the game can customize appearance at runtime.

- `Body/Base`: gender-specific base bodies with no baked clothing, hair, weapons, or class gear.
- `Hair`: hair sprites or rig parts by style and color.
- `Eyes`: eye sprites or color masks.
- `Mouth`: mouth sprites or expression masks.
- `Outfits`: clothing and armor layers.
- `Weapons`: held weapons and class tools.
- `References`: concept art and non-runtime reference crops.

Runtime character previews should compose these layers instead of using one full-body image.
