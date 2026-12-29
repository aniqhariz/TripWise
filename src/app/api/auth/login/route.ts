import { NextRequest, NextResponse } from "next/server";
import { loadServerUsers } from "@/lib/csv-dataset";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };
    const rawUser = body.username?.trim().replace(/^@+/, "") ?? "";
    const rawPass = body.password ?? "";

    if (!rawUser || !rawPass) {
      return NextResponse.json(
        { ok: false, error: "Username dan password wajib diisi." },
        { status: 400 },
      );
    }

    const users = loadServerUsers();
    const matched = users.find(
      (u) =>
        u.username.toLowerCase() === rawUser.toLowerCase() ||
        u.email.toLowerCase() === rawUser.toLowerCase(),
    );

    if (!matched) {
      return NextResponse.json(
        { ok: false, error: "Akun tidak ditemukan." },
        { status: 401 },
      );
    }

    if (matched.password !== rawPass) {
      return NextResponse.json(
        { ok: false, error: "Password tidak sesuai." },
        { status: 401 },
      );
    }

    return NextResponse.json({
      ok: true,
      user: {
        username: matched.username,
        displayName: matched.fullName.split(" ")[0] || matched.username,
        fullName: matched.fullName,
        email: matched.email,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Permintaan login tidak valid." },
      { status: 400 },
    );
  }
}
