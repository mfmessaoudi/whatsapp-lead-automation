import { logger } from "./logger";

export interface SendMessageParams {
  provider: string;
  phoneNumberId: string;
  toPhone: string;
  message: string;
  accessToken: string;
}

export async function sendWhatsappMessage(params: SendMessageParams): Promise<boolean> {
  const { provider, phoneNumberId, toPhone, message, accessToken } = params;

  if (!accessToken || accessToken === "mock") {
    logger.info({ provider, toPhone, message }, "Mock WhatsApp send (no token configured)");
    return true;
  }

  try {
    if (provider === "meta") {
      const url = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: toPhone,
          type: "text",
          text: { body: message },
        }),
      });
      return response.ok;
    }

    if (provider === "twilio") {
      logger.info({ toPhone, message }, "Twilio mock send");
      return true;
    }

    if (provider === "360dialog") {
      logger.info({ toPhone, message }, "360dialog mock send");
      return true;
    }

    return true;
  } catch (err) {
    logger.error({ err }, "Failed to send WhatsApp message");
    return false;
  }
}
