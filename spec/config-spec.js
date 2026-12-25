"use babel";

import Config from "../dist/config";

describe("Config", () => {
  beforeEach(() => {
    spyOn(atom.notifications, "addError");
  });

  it("should read config values", () => {
    atom.config.set("Hydrogen.read", JSON.stringify("bar"));
    expect(Config.getJson("read")).toEqual("bar");
  });

  it("should return {} for broken config", () => {
    atom.config.set("Hydrogen.broken", "foo");
    expect(Config.getJson("broken")).toEqual({});
  });

  it("distinguishes empty gateway settings from invalid JSON", () => {
    for (const value of ["", "[]"]) {
      atom.config.set("Hydrogen.gateways", value);
      expect(Config.getJson("gateways", null)).toEqual([]);
    }
    expect(atom.notifications.addError).not.toHaveBeenCalled();
    atom.config.set("Hydrogen.gateways", "[");
    expect(Config.getJson("gateways", null)).toBeNull();
    expect(atom.notifications.addError).toHaveBeenCalledTimes(1);
  });

  it("accepts gateway lists and preserves additional connection options", () => {
    const gateways = [
      {
        name: "Remote",
        options: { baseUrl: "http://localhost:8888", timeout: 5 },
      },
    ];
    atom.config.set("Hydrogen.gateways", JSON.stringify(gateways));
    expect(Config.getJson("gateways")).toEqual(gateways);
  });

  it("rejects a single gateway object before it reaches the picker", () => {
    const gateway = {
      name: "Remote",
      options: { baseUrl: "http://localhost" },
    };
    atom.config.set("Hydrogen.gateways", JSON.stringify(gateway));
    expect(Config.getJson("gateways", null)).toBeNull();
    expect(atom.notifications.addError).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed entries anywhere in the gateway list", () => {
    const gateway = {
      name: "Remote",
      options: { baseUrl: "http://localhost" },
    };
    for (const entry of [
      null,
      {},
      { name: "Remote" },
      { ...gateway, name: "" },
      { name: "Remote", options: { baseUrl: 3 } },
    ]) {
      atom.config.set("Hydrogen.gateways", JSON.stringify([gateway, entry]));
      expect(Config.getJson("gateways", null)).toBeNull();
    }
  });

  it("requires string-valued objects for mappings and startup code", () => {
    for (const key of ["languageMappings", "startupCode"]) {
      for (const value of [null, [], { python: 1 }]) {
        atom.config.set(`Hydrogen.${key}`, JSON.stringify(value));
        expect(Config.getJson(key)).toEqual({});
      }
      const mapping = { python: "example" };
      atom.config.set(`Hydrogen.${key}`, JSON.stringify(mapping));
      expect(Config.getJson(key)).toEqual(mapping);
    }
  });
});
