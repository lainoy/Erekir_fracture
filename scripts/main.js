const mod = Vars.mods.getMod("erekir-fracture");
Vars.content.setCurrentMod(null);
const fracture = extend(ItemTurret, "fracture", {
    displayDescription(){ return this.description; }
});
Vars.content.setCurrentMod(mod);
fracture.minfo.mod = mod;

const flame = extend(ContinuousFlameBulletType, {});
flame.damage = 65;
flame.length = 105;
flame.width = 4.5;
flame.colors = [
    Color.valueOf("e8e6ff8c"), Color.valueOf("819aebb3"),
    Color.valueOf("786bedcc"), Color.valueOf("c3cdfa"), Color.white
];
flame.shootEffect = Fx.randLifeSpark;
flame.smokeEffect = Fx.shootBigSmoke;
flame.hitEffect = Fx.hitBulletColor;
flame.despawnEffect = Fx.none;
flame.hitColor = Items.tungsten.color;
flame.continuous = false;
flame.ammoMultiplier = 4;
flame.pierce = true;
flame.pierceArmor = false;
flame.knockback = 4;
flame.status = StatusEffects.slow;
flame.lifetime = 19;
flame.drawFlare = false;
flame.collidesAir = true;
const pow = new Interp.PowIn(1.6);
flame.lengthInterp = new Interp({ apply: f => pow.apply(1 - f) });

fracture.requirements = ItemStack.with(Items.beryllium, 10, Items.graphite, 30, Items.silicon, 35);
fracture.category = Category.turret;
fracture.buildVisibility = BuildVisibility.shown;
fracture.ammo(Items.graphite, flame);

const glow = new RegionPart("-glow");
glow.drawRegion = false;
glow.heatColor = Color.valueOf("768a9a");
glow.heatProgress = DrawPart.PartProgress.warmur;

const draw = new DrawTurret("reinforced-");
draw.parts.add(glow);
fracture.drawer = draw;

fracture.size = 2;
fracture.health = 1680;
fracture.range = 90;
fracture.reload = 25;
fracture.rotateSpeed = 3;
fracture.shootCone = 15;
fracture.inaccuracy = 0;
fracture.shootY = 4;
fracture.shake = 1;
fracture.recoil = 2.5;
fracture.recoilTime = 10;
fracture.cooldownTime = 25;
fracture.outlineColor = Pal.darkOutline;
fracture.envEnabled |= Env.space;
fracture.shootSound = Sounds.shootFlame;

fracture.liquidCapacity = 10;
fracture.coolantMultiplier = 7.5;
fracture.coolant = fracture.consume(new ConsumeLiquid(Liquids.water, 10 / 60));

const blocks = Vars.content.blocks();
blocks.remove(fracture, true);
blocks.insert(blocks.indexOf(Blocks.diffuse, true), fracture);
for(let i = 0; i < blocks.size; i++) blocks.get(i).id = i;

fracture.shownPlanets.add(Planets.erekir);
fracture.databaseTabs.add(Planets.erekir);

Events.on(ContentInitEvent, () => {
    const node = new TechTree.TechNode(Blocks.breach.techNode, fracture, fracture.researchRequirements());
    const diffuse = Blocks.diffuse.techNode;
    diffuse.parent.children.remove(diffuse);
    diffuse.parent = node;
    node.children.add(diffuse);
    const deepen = n => {
        n.depth = n.parent.depth + 1;
        n.children.each(c => deepen(c));
    };
    deepen(diffuse);
});

if(Core.settings.getString("locale") == "router"){
    const toRouter = s => String(s).replace(/\S/g, String.fromCharCode(63630));
    fracture.localizedName = toRouter("Fracture");
    fracture.description = toRouter("Fires short bursts of percing flame that knock back and slow enemies.");
}
