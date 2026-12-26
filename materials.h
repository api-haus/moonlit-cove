// Relative coefficients for the reduced model. These are voiced by ear,
// with the mass order and finish informed by the named materials.
enum { MAPLE, BLACKWOOD, COCOBOLO, GOLDEN_BURL, REDWOOD, JADE,
       IVORY, CERAMIC, OBSIDIAN, FACETED_GLASS, MAGNET, SLIME, SOAP, GLOW, NIGHTLIGHT, GIFT, ORNAMENT, PUMPKIN, EGG, TOMBSTONE, MOAI, LEAF_LANTERN, DRINK, SPECIMEN, FLUFF, BATH_BOMB, BIRD, MATERIAL_COUNT };
typedef struct {
 float mass, mobility, pitch, bandwidth, edge, bounce, carry;
} BeadMaterial;
static const BeadMaterial materials[MATERIAL_COUNT]={
 // Mass  Motion Pitch Width Edge Bounce Carry: how well its knock is heard from space
 {1.00f, 1.00f, 1.00f, 1.00f, 1.00f,.46f, 1.00f}, // Maple
 {1.53f,  .67f,  .79f,  .90f,  .82f,.36f, 1.00f}, // African blackwood
 {1.31f,  .78f,  .90f,  .98f, 1.02f,.43f, 1.00f}, // Cocobolo
 {1.15f,  .91f,  .95f,  .96f,  .89f,.43f, 1.00f}, // Golden burl
 { .70f, 1.14f,  .83f, 1.24f,  .68f,.30f, 1.00f}, // Redwood
 {1.92f,  .71f, 1.16f,  .62f, 1.08f,.55f,  .60f}, // Jade
 {1.46f,  .89f, 1.16f,  .79f, 1.39f,.57f,  .50f}, // Ivory-look resin
 {1.62f,  .85f, 1.41f,  .53f, 1.46f,.61f,  .40f}, // Glazed ceramic
 {1.70f,  .78f, 1.19f,  .98f, 1.32f,.50f,  .50f}, // Obsidian
 {1.48f,  .92f, 1.57f,  .48f, 1.45f,.64f,  .30f}, // Faceted glass
 {1.82f,  .73f, 1.22f,  .79f, 1.32f,.48f,  .35f}, // Magnet
 { .80f,  .80f,  .88f, 2.40f,  .12f,.12f,  .40f}, // Slime
 { .85f, 1.30f,  .70f, 2.10f,  .22f,.18f,  .20f}, // Soap
 { .62f, 1.10f, 1.22f, 1.60f,  .85f,.52f,  .60f}, // Glow plastic, hollow
 { .55f, 1.18f, 1.30f, 1.00f,  .70f,.38f,  .50f}, // Nightlight
 { .95f,  .96f,  .74f, 2.20f,  .30f,.24f,  .80f}, // Gift, a wrapped box
 { .58f, 1.10f, 1.74f,  .40f, 1.52f,.52f,  .25f}, // Ornament, thin silvered glass
 { .90f,  .88f,  .70f, 2.05f,  .26f,.26f,  .90f}, // Pumpkin, hollowed out
 { .45f, 1.18f, 1.62f,  .70f, 1.20f,.42f,  .50f}, // Egg, painted
 {2.10f,  .62f,  .90f, 1.10f,  .92f,.20f,  .80f}, // Tombstone
 {2.20f,  .60f,  .82f, 1.16f,  .90f,.18f,  .90f}, // Moai, volcanic stone
 {1.05f,  .90f,  .76f, 1.20f,  .80f,.32f, 1.00f}, // Leaf lantern, a hollow log
 {1.12f,  .90f, 1.34f,  .55f, 1.24f,.40f,  .35f}, // Drink, in glass or metal
 { .70f, 1.05f, 1.10f, 1.30f,  .60f,.34f,  .50f}, // Specimen, a small living thing
 { .42f, 1.20f,  .72f, 2.40f,  .10f,.16f,  .30f}, // Fluff
 { .60f, 1.02f,  .68f, 2.40f,  .16f,.14f,  .50f}, // Bath bomb, pressed powder
 { .50f, 1.12f,  .74f, 2.40f,  .10f,.16f,  .30f}, // Bird, all feathers
};
