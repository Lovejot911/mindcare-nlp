export function createDemoToken(payload: Record<string, unknown>) {
  const encode = (value: Record<string, unknown>) => {
    const json = JSON.stringify(value);
    const base64 =
      typeof globalThis.btoa === "function"
        ? globalThis.btoa(unescape(encodeURIComponent(json)))
        : Buffer.from(json).toString("base64");
    return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  };

  return `${encode({ alg: "none", typ: "JWT" })}.${encode({
    sub: "demo-student",
    uid: "demo-student",
    provider: "demo",
    email: "demo.student@mindcare.local",
    name: "Demo Student",
    ...payload
  })}.demo`;
}
