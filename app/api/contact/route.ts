import { NextResponse } from "next/server";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

function clean(v: unknown) {
  return String(v ?? "").toString().slice(0, 2000);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const honeypot = clean(body._honeypot);
    if (honeypot) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const name = clean(body.name);
    const email = clean(body.email);
    const phone = clean(body.phone);
    const address = clean(body.address);
    const message = clean(body.message);
    const title = clean(body.title || "Website contact");
    const submittedAt = clean(
      body._submittedAt || new Date().toISOString()
    );

    if (!name || !email || !message) {
      return NextResponse.json(
        { ok: false, error: "Missing required fields." },
        { status: 400 }
      );
    }

    const to = process.env.MAIL_TO || "primeroofcare@gmail.com";
    const from =
      process.env.MAIL_FROM ||
      "Prime Roof Care <onboarding@resend.dev>";

    const subject = `Prime Roof Care: ${title}`;

    const text = [
      `New message from ${name}`,
      `Email: ${email}`,
      `Phone: ${phone || "-"}`,
      `Address: ${address || "-"}`,
      "",
      "Message:",
      message,
      "",
      "-----",
      `Submitted at: ${submittedAt}`,
    ].join("\n");

    const html = `
      <div style="font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto">
        <h2>New message from ${name}</h2>
        <p><b>Email:</b> ${email}</p>
        <p><b>Phone:</b> ${phone || "-"}</p>
        <p><b>Address:</b> ${address || "-"}</p>
        <hr/>
        <p style="white-space:pre-wrap">${message.replace(/</g, "&lt;")}</p>
        <hr/>
        <p style="color:#666;font-size:12px">Submitted at: ${submittedAt}</p>
      </div>
    `;

    const { error } = await resend.emails.send({
      to,
      from,
      subject,
      text,
      html,
      reply_to: email,
      headers: { "X-PRC-Form": title },
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      {
        ok: false,
        error: err?.message || "Server error",
      },
      { status: 500 }
    );
  }
}
