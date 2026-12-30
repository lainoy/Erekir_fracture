// Fracture из Mindustry, коммит a526c2e8db (27.12.2021), перенесено на API v8.
// имя блока без префикса мода: просто "fracture"
const mod = Vars.mods.getMod("erekir-fracture");
Vars.content.setCurrentMod(null);
// свой displayDescription: без строки "Модификация: ..." под описанием
const fracture = extend(ItemTurret, "fracture", {
    displayDescription(){ return this.description; }
});
Vars.content.setCurrentMod(mod);
fracture.minfo.mod = mod; // чтобы игра всё равно сгенерировала контур и иконки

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
flame.pierceArmor = false; // в 2021 этого свойства у пламени не было
flame.knockback = 4;
flame.status = StatusEffects.slow;
flame.lifetime = 19;
flame.drawFlare = false;
flame.collidesAir = true;
const pow = new Interp.PowIn(1.6);
flame.lengthInterp = new Interp({ apply: f => pow.apply(1 - f) });

fracture.requirements = ItemStack.with(Items.graphite, 30, Items.silicon, 35, Items.beryllium, 10);
fracture.category = Category.turret;
fracture.buildVisibility = BuildVisibility.shown;
fracture.ammo(Items.graphite, flame);

const glow = new RegionPart("-glow");
glow.drawRegion = false;
glow.heatColor = Color.valueOf("768a9a");
glow.heatProgress = DrawPart.PartProgress.warmup;

const draw = new DrawTurret("reinforced-");
draw.parts.add(glow);
fracture.drawer = draw;

fracture.size = 2;
fracture.squareSprite = false;
fracture.health = 1680;
fracture.range = 90;
fracture.reload = 25;
fracture.rotateSpeed = 3;
fracture.shootCone = 15;
fracture.inaccuracy = 0;
fracture.shootY = 4;
fracture.shake = 1;
fracture.recoil = 2.5;
fracture.recoilTime = 10;   // старое restitution = 0.1
fracture.cooldownTime = 25; // старое cooldown = 0.04
fracture.outlineColor = Pal.darkOutline;
fracture.envEnabled |= Env.space;
fracture.shootSound = Sounds.shootFlame; // огненный залп, как у Scorch

// водяное охлаждение: 150% скорости стрельбы (1 + 10/60 * 0.4 * 7.5 = 1.5), расход 10 воды/с
fracture.liquidCapacity = 10;
fracture.coolantMultiplier = 7.5;
fracture.coolant = fracture.consume(new ConsumeLiquid(Liquids.water, 10 / 60));

// порядок в базе данных и меню: Fracture перед Diffuse.
// Только в одиночной игре: по сети номера блоков должны быть ванильными (мод скрытый, hidden: true)
const blocks = Vars.content.blocks();
function setOrder(move){
    const target = move ? blocks.indexOf(Blocks.diffuse, true) : blocks.size - 1;
    if(blocks.indexOf(fracture, true) == target) return;

    blocks.remove(fracture, true);
    if(move) blocks.insert(blocks.indexOf(Blocks.diffuse, true), fracture);
    else blocks.add(fracture);

    for(let i = 0; i < blocks.size; i++) blocks.get(i).id = i;
}

// Сразу выставляем порядок при загрузке мода, не ждём первого Trigger.update.
setOrder(!Vars.net.active());

// на сервере без мода турель прячется; сервер с модом отвечает, и она появляется
Events.run(Trigger.update, () => {
    if(!Vars.headless) setOrder(!Vars.net.active());
    if(!Vars.net.active()) fracture.buildVisibility = BuildVisibility.shown;
    centerRadar(); // <- положение радара в древе
});

// Trigger.update может не сработать после выхода в меню.
// При переходе в меню после отключения от сервера сразу возвращаем Fracture перед Diffuse.
Events.on(StateChangeEvent, event => {
    if(event.to == mindustry.core.GameState.State.menu && !Vars.net.active()){
        setOrder(true);
    }
});
function serverHandler(){
    Vars.netServer.addPacketHandler("fracture-check", (player, text) => Call.clientPacketReliable(player.con, "fracture-ok", ""));
}
Events.on(ServerLoadEvent, () => serverHandler());
Events.on(ClientLoadEvent, () => {
    serverHandler(); // для игры, которую создал сам игрок
    Vars.netClient.addPacketHandler("fracture-ok", text => { fracture.buildVisibility = BuildVisibility.shown; });
});
Events.on(WorldLoadEvent, () => {
    if(!Vars.net.client()) return;
    fracture.buildVisibility = BuildVisibility.hidden;
    Time.runTask(60, () => Call.serverPacketReliable("fracture-check", ""));
});

// ===== ПОЛОЖЕНИЕ РАДАРА В ДРЕВЕ ТЕХНОЛОГИЙ (начало) =====
// Эта функция ставит Radar ровно по центру над Breach.
// Горизонталь задаёт строка "radar.x = breach.x" внутри неё.
// Функция вызывается строкой centerRadar(); выше, в Events.run(Trigger.update, ...)
function centerRadar(){
    if(Vars.headless || Vars.ui == null || Vars.ui.research == null || !Vars.ui.research.isShown()) return;
    let breach = null, radar = null;
    Vars.ui.research.nodes.each(n => {
        if(n.node.content == Blocks.breach) breach = n;
        if(n.node.content == Blocks.radar) radar = n;
    });
    // ГЛАВНАЯ СТРОКА: чтобы сдвинуть вправо, напишите breach.x + 70, влево: breach.x - 70
    if(breach != null && radar != null) radar.x = breach.x;
}
// ===== ПОЛОЖЕНИЕ РАДАРА (конец) =====

fracture.shownPlanets.add(Planets.erekir);
fracture.databaseTabs.add(Planets.erekir);

// древо технологий: Breach -> Fracture -> Diffuse ("Разброс")
Events.on(ContentInitEvent, () => {
    const node = new TechTree.TechNode(Blocks.breach.techNode, fracture, fracture.researchRequirements());
    const diffuse = Blocks.diffuse.techNode;
    diffuse.parent.children.remove(diffuse);
    diffuse.parent = node;
    node.children.add(diffuse);
    // пересчитать глубину всей перенесённой ветки
    const deepen = n => {
        n.depth = n.parent.depth + 1;
        n.children.each(c => deepen(c));
    };
    deepen(diffuse);
});

// router: игра не читает bundle_router.properties из модов (своего файла для router у неё нет),
// поэтому заменяем буквы на значки маршрутизатора сами
if(Core.settings.getString("locale") == "router"){
    const toRouter = s => String(s).replace(/\S/g, String.fromCharCode(63630));
    fracture.localizedName = toRouter("Fracture");
    fracture.description = toRouter("Fires short bursts of piercing flame that knock back and slow enemies.");
}
