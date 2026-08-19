import { AuthUser, LoginInput, LoginResponse } from "@/lib/auth/schemas";

const MOCK_PASSWORD = "password";

const accounts: Array<{ username: string; email: string; password: string; user: AuthUser }> = [
  {
    username: "pemain",
    email: "meimei@binnabanua.id",
    password: MOCK_PASSWORD,
    user: {
      id: "ssb-player-123",
      name: "Imanda",
      email: "meimei@binnabanua.id",
      role: "student",
      avatar: "/agim.png",
      badge: "Premium",
      schoolDomain: "binna-banua",
    },
  },
  {
    username: "orangtua",
    email: "orangtua.mei@gmail.com",
    password: MOCK_PASSWORD,
    user: {
      id: "ssb-parent-123",
      name: "H. Budi Santosa",
      email: "orangtua.mei@gmail.com",
      role: "parent",
      avatar: "/agim.png",
      badge: "Orang Tua",
      schoolDomain: "binna-banua",
    },
  },
  {
    username: "pelatih",
    email: "pelatih@binnabanua.id",
    password: MOCK_PASSWORD,
    user: {
      id: "ssb-coach-123",
      name: "Coach Bima",
      email: "pelatih@binnabanua.id",
      role: "teacher",
      avatar: "/bb.png",
      badge: "Pelatih",
      schoolDomain: "binna-banua",
    },
  },
];

const wait = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));

function findAccount(username: string) {
  const key = username.trim().toLowerCase();
  return accounts.find((account) => account.username === key || account.email === key);
}

export async function mockLogin(input: LoginInput): Promise<LoginResponse> {
  await wait();
  const account = findAccount(input.username);
  if (!account || input.password !== account.password) {
    throw new Error("Username atau password tidak sesuai.");
  }

  return {
    token: `mock-jwt.${account.user.role}.${account.user.id}`,
    token_type: "Bearer",
    user: account.user,
  };
}

export async function mockMe(token: string): Promise<AuthUser> {
  await wait(180);
  const account = accounts.find((item) => token.includes(item.user.id));
  if (!account) {
    throw new Error("Sesi tidak valid. Masuk kembali.");
  }
  return account.user;
}

export async function mockLogout() {
  await wait(120);
}
