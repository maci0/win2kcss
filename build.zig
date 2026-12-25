const std = @import("std");

/// Exposes the built files two ways:
///
///     const win2kcss = b.dependency("win2kcss", .{});
///     exe.root_module.addImport("win2kcss", win2kcss.module("win2kcss"));
///     const core: std.Build.LazyPath = win2kcss.path("dist/css/core.min.css");
///
/// The release archive carries dist/. In a checkout, `bun run build` makes it.
pub fn build(b: *std.Build) void {
    _ = b.addModule("win2kcss", .{ .root_source_file = b.path("dist/win2kcss.zig") });

    const tests = b.addTest(.{ .root_module = b.createModule(.{
        .root_source_file = b.path("dist/win2kcss.zig"),
        .target = b.graph.host,
    }) });
    b.step("test", "Check the embedded files").dependOn(&b.addRunArtifact(tests).step);
}
