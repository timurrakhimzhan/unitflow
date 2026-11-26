import { assert, describe, it } from "@effect/vitest";
import { toSerializable } from "../src/serializable.js";

describe("toSerializable", () => {
  it("describes bytes and long data URLs instead of copying them", () => {
    const image = `data:image/png;base64,${"A".repeat(1000)}`;
    assert.deepStrictEqual(
      toSerializable({ bytes: new Uint8Array(4096), buffer: new ArrayBuffer(16), image, icon: "data:,x" }),
      {
        bytes: { type: "Uint8Array", byteLength: 4096 },
        buffer: { type: "ArrayBuffer", byteLength: 16 },
        image: { type: "DataURL", length: image.length, prefix: image.slice(0, 64) },
        icon: "data:,x",
      },
    );
  });

  it("degrades functions, bigints and cycles, and keeps a shared object whole", () => {
    const shared = { n: 1 };
    const loop: Record<string, unknown> = { run: () => 1, big: 10n, a: shared, b: shared };
    loop["self"] = loop;
    assert.deepStrictEqual(toSerializable(loop), {
      run: "[function]",
      big: "10",
      a: { n: 1 },
      b: { n: 1 },
      self: "[circular]",
    });
  });
});
