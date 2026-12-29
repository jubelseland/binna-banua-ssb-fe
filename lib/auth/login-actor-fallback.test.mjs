import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackLoginActor } from "./login-actor-fallback.ts";

const apiError = (status, errorCode, message = "") => Object.assign(new Error(message), { status, data: { success: false, message, error_code: errorCode } });

const wrongPassword = apiError(422, "VALIDATION_ERROR", "Email, NISN, atau password salah");
const noPwaAccess = apiError(403, "FORBIDDEN_ROLE", "Anda tidak memiliki akses ke aplikasi PWA");
const inactive = apiError(403, "FORBIDDEN_ROLE", "Akun tidak aktif");
const throttled = apiError(429, undefined, "Too Many Attempts.");
const offline = Object.assign(new Error("Tidak bisa terhubung ke server."), { status: 0 });
const actorNotOwned = apiError(422, "INVALID_ACTOR_CONTEXT", "Actor context tidak dimiliki user");

test("login tanpa active_actor tidak pernah diulang", () => {
  for (const error of [wrongPassword, noPwaAccess, inactive, throttled, offline, actorNotOwned]) {
    assert.equal(fallbackLoginActor(error, undefined), null);
  }
});

test("sandi salah, tanpa akses, akun nonaktif, throttle, dan offline tidak diulang dengan actor lain", () => {
  for (const actor of ["coach", "employee"]) {
    for (const error of [wrongPassword, noPwaAccess, inactive, throttled, offline]) {
      assert.equal(fallbackLoginActor(error, actor), null);
    }
  }
});

test("actor yang tidak dimiliki dicoba sekali dengan actor staf lainnya", () => {
  assert.equal(fallbackLoginActor(actorNotOwned, "coach"), "employee");
  assert.equal(fallbackLoginActor(actorNotOwned, "employee"), "coach");
});

test("actor selain coach/employee tidak punya cadangan", () => {
  assert.equal(fallbackLoginActor(actorNotOwned, "student"), null);
});

test("error tanpa bentuk API tidak diulang", () => {
  assert.equal(fallbackLoginActor(null, "coach"), null);
  assert.equal(fallbackLoginActor("gagal", "coach"), null);
  assert.equal(fallbackLoginActor(new Error("x"), "coach"), null);
});
