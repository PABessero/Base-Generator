package blockdump;

import com.google.gson.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.EmptyBlockGetter;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.Property;
import net.neoforged.bus.api.*;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.event.lifecycle.FMLLoadCompleteEvent;

/** Writes what the game knows about every block to a JSON lines file, then stops the game. */
@Mod("blockdump")
public class BlockDump {
    public BlockDump(IEventBus bus) {
        bus.addListener(EventPriority.LOWEST, FMLLoadCompleteEvent.class, e -> e.enqueueWork(BlockDump::dump));
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    static String val(BlockState s, Property p) { return p.getName(s.getValue(p)); }

    /** FramedBlocks' own check of which blocks a frame can take the look of (reached by reflection, so the mod builds without it). */
    static Object camo; static java.lang.reflect.Method camoOk;

    /** The solid part of every state of the framed blocks slopes are made of, sampled on a grid, and how a frame saves its look. */
    static void framed(Gson g) throws Exception {
        if (camoOk == null) return;
        try (Writer w = Files.newBufferedWriter(Path.of(System.getProperty("blockdump.framed", "framed.jsonl")), StandardCharsets.UTF_8)) {
            for (Block b : BuiltInRegistries.BLOCK) {
                var id = BuiltInRegistries.BLOCK.getKey(b);
                if (!id.getNamespace().equals("framedblocks") || !id.getPath().matches("framed_(cube|glowing_cube|slab|pillar|half_pillar|slope|corner_slope|inner_corner_slope|(inner_)?(prism|threeway)_corner)")) continue;
                for (BlockState s : b.getStateDefinition().getPossibleStates()) {
                    JsonObject o = new JsonObject(), props = new JsonObject();
                    o.addProperty("id", id.toString());
                    for (Property p : s.getProperties()) props.addProperty(p.getName(), val(s, p));
                    o.add("props", props);
                    var boxes = s.getShape(EmptyBlockGetter.INSTANCE, BlockPos.ZERO).toAabbs();
                    StringBuilder bits = new StringBuilder();
                    for (int y = 0; y < 8; y++) for (int z = 0; z < 8; z++) for (int x = 0; x < 8; x++) {
                        double px = (x + .5) / 8, py = (y + .5) / 8, pz = (z + .5) / 8;
                        bits.append(boxes.stream().anyMatch(a -> a.contains(px, py, pz)) ? '1' : '0');
                    }
                    o.addProperty("solid", bits.toString());
                    w.write(g.toJson(o)); w.write('\n');
                }
                if (b.defaultBlockState().hasBlockEntity()) {
                    var be = ((EntityBlock) b).newBlockEntity(BlockPos.ZERO, b.defaultBlockState());
                    var c = java.util.Arrays.stream(camo.getClass().getSuperclass().getDeclaredMethods()).filter(m -> m.getName().equals("createContainer") && m.getReturnType().getSimpleName().equals("SimpleBlockCamoContainer")).findFirst().get();
                    c.setAccessible(true);
                    Object box = c.invoke(camo, Blocks.OAK_LOG.defaultBlockState(), null, BlockPos.ZERO, null, null);
                    for (Class<?> k = be.getClass(); k != null; k = k.getSuperclass()) for (var f : k.getDeclaredFields()) if (f.getType().getSimpleName().equals("CamoContainer") && !java.lang.reflect.Modifier.isFinal(f.getModifiers())) { f.setAccessible(true); f.set(be, box); }
                    var access = net.minecraft.core.RegistryAccess.fromRegistryOfRegistries(BuiltInRegistries.REGISTRY);
                    System.out.println("FRAMED " + id + " " + be.saveWithFullMetadata(access));
                }
            }
        }
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    static void dump() {
        try {
            Class<?> f = Class.forName("xfacthd.framedblocks.common.data.camo.block.BlockCamoContainerFactory");
            for (var h : Class.forName("xfacthd.framedblocks.common.FBContent").getDeclaredFields()) if (h.getName().matches("FACTORY_BLOCK")) { h.setAccessible(true); camo = ((java.util.function.Supplier<?>) h.get(null)).get(); }
            if (camo == null) camo = f.getConstructor().newInstance();
            for (var m : f.getDeclaredMethods()) if (m.getName().equals("isValidBlock")) { m.setAccessible(true); camoOk = m; }
        } catch (Throwable t) { System.out.println("no FramedBlocks: " + t); }
        Path out = Path.of(System.getProperty("blockdump.out", "blocks.jsonl"));
        Gson g = new GsonBuilder().disableHtmlEscaping().create();
        try (Writer w = Files.newBufferedWriter(out, StandardCharsets.UTF_8)) {
            for (Block b : BuiltInRegistries.BLOCK) {
                JsonObject o = new JsonObject();
                o.addProperty("id", BuiltInRegistries.BLOCK.getKey(b).toString());
                BlockState s = b.defaultBlockState();
                o.addProperty("key", b.getDescriptionId());
                o.addProperty("item", b.asItem() == Items.AIR ? null : BuiltInRegistries.ITEM.getKey(b.asItem()).toString());
                var e = EmptyBlockGetter.INSTANCE; var z = BlockPos.ZERO;
                try { o.addProperty("light", s.getLightEmission(e, z)); } catch (Throwable t) { o.addProperty("light", s.getLightEmission()); }
                try { o.addProperty("full", s.isCollisionShapeFullBlock(e, z)); } catch (Throwable t) { o.addProperty("err", String.valueOf(t)); }
                try { o.addProperty("shape", Block.isShapeFullBlock(s.getShape(e, z))); } catch (Throwable t) { }
                try { o.addProperty("solidRender", s.isSolidRender(e, z)); o.addProperty("lightBlock", s.getLightBlock(e, z)); } catch (Throwable t) { }
                o.addProperty("occlude", s.canOcclude());
                o.addProperty("be", b instanceof EntityBlock);
                o.addProperty("hard", s.getDestroySpeed(e, z));
                o.addProperty("falls", b instanceof FallingBlock);
                if (camoOk != null) try { o.addProperty("camo", (Boolean) camoOk.invoke(camo, s, e, z, null)); } catch (Throwable t) { o.addProperty("camo", false); }
                String kind = b instanceof StairBlock ? "stairs" : b instanceof SlabBlock ? "slab" : b instanceof FenceBlock ? "fence" : b instanceof WallBlock ? "wall"
                    : b instanceof IronBarsBlock ? "pane" : b instanceof LadderBlock ? "ladder" : b instanceof ChainBlock ? "chain" : b instanceof LeavesBlock ? "leaves"
                    : b instanceof RotatedPillarBlock ? "pillar" : b instanceof LiquidBlock ? "liquid" : "";
                if (!kind.isEmpty()) o.addProperty("kind", kind);
                JsonObject props = new JsonObject(), def = new JsonObject();
                for (Property p : s.getProperties()) {
                    JsonArray a = new JsonArray();
                    for (Object v : p.getPossibleValues()) a.add(p.getName((Comparable) v));
                    props.add(p.getName(), a); def.addProperty(p.getName(), val(s, p));
                }
                if (props.size() > 0) { o.add("props", props); o.add("def", def); }
                w.write(g.toJson(o)); w.write('\n');
            }
            framed(g);
        } catch (Throwable t) { t.printStackTrace(); Runtime.getRuntime().halt(1); }
        System.out.println("BLOCKDUMP DONE");
        Runtime.getRuntime().halt(0);
    }
}
