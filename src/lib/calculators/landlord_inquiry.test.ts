import { describe, it, expect } from "vitest";
import {
  generateLandlordInquiry,
  generateWhatsAppInquiryUrl,
  sanitizePhoneNumber,
  PropertyInquiryContext,
  LandlordInquiryOptions,
} from "./landlord_inquiry";

describe("Landlord Inquiry Template Generator", () => {
  const sampleProperty: PropertyInquiryContext = {
    title: "Ático luminoso con terraza en Ruzafa",
    price: 1250,
    neighborhood: "Ruzafa (L'Eixample)",
    agentName: "Inmobiliaria Valencia Centro",
    agentPhone: "+34 612 34 56 78",
    sourceUrl: "https://www.idealista.com/inmueble/10293847/",
  };

  it("generates formal Spanish agency contact message with full legal and solvency clauses", () => {
    const options: LandlordInquiryOptions = {
      tone: "formal",
      targetMoveInDate: "15 de Noviembre 2026",
      includePet: true,
      includeSolvencyDossier: true,
      senderName: "Patryk y Marlena",
    };

    const result = generateLandlordInquiry(sampleProperty, options);

    expect(result.subject).toContain("Solicitud de visita e información");
    expect(result.greeting).toContain("Estimado/a Inmobiliaria Valencia Centro");
    expect(result.body).toContain("Ingeniero de software");
    expect(result.body).toContain("Seguro de Impago");
    expect(result.body).toContain("inferior al 30%");
    expect(result.body).toContain("Pasaporte Veterinario Europeo");
    expect(result.fullMessage).toContain("Atentamente,");
    expect(result.whatsappUrl).toContain("https://wa.me/34612345678");
  });

  it("describes the rent-default insurance documents as prepared, not approved by an insurer", () => {
    const result = generateLandlordInquiry(sampleProperty, { tone: "formal", includeSolvencyDossier: true });

    expect(result.body).toContain("Seguro de Impago");
    expect(result.body).not.toMatch(/aprobad/i);
  });

  it("generates warm professional message tailored for Idealista direct landlord chat", () => {
    const options: LandlordInquiryOptions = {
      tone: "warm_professional",
      targetMoveInDate: "Noviembre 2026",
      includePet: true,
      includeSolvencyDossier: true,
    };

    const result = generateLandlordInquiry(sampleProperty, options);

    expect(result.subject).toContain("Interesados en el piso en Ruzafa");
    expect(result.greeting).toContain("Hola Inmobiliaria Valencia Centro,");
    expect(result.body).toContain("nos ha encantado vuestro piso");
    expect(result.body).toContain("vivienda habitual");
    expect(result.body).toContain("gato adulto esterilizado");
    expect(result.fullMessage).toContain("Un saludo cordial,");
  });

  it("generates bulleted WhatsApp quick contact message with bolding", () => {
    const options: LandlordInquiryOptions = {
      tone: "whatsapp_quick",
      targetMoveInDate: "Noviembre 2026",
      includePet: true,
      includeSolvencyDossier: true,
    };

    const result = generateLandlordInquiry(sampleProperty, options);

    expect(result.greeting).toContain("¡Hola Inmobiliaria Valencia Centro! 👋");
    expect(result.body).toContain("*Ruzafa (L'Eixample)*");
    expect(result.body).toContain("• *Solvencia*:");
    expect(result.body).toContain("• *Mascota*:");
    expect(result.whatsappUrl).toContain("wa.me/34612345678?text=");
  });

  it("omits pet clause when includePet is false", () => {
    const options: LandlordInquiryOptions = {
      tone: "warm_professional",
      includePet: false,
      includeSolvencyDossier: true,
    };

    const result = generateLandlordInquiry(sampleProperty, options);

    expect(result.body).not.toContain("gato");
    expect(result.body).not.toContain("mascota");
    expect(result.body).toContain("Seguro de Impago");
  });

  it("sanitizes phone numbers and generates valid WhatsApp URLs", () => {
    expect(sanitizePhoneNumber("+34 612 34 56 78")).toBe("34612345678");
    expect(sanitizePhoneNumber("0034612345678")).toBe("34612345678");
    expect(sanitizePhoneNumber("612-345-678")).toBe("612345678");
    expect(sanitizePhoneNumber(null)).toBe("");

    const urlWithPhone = generateWhatsAppInquiryUrl({
      phone: "+34 612 345 678",
      text: "¡Hola!",
    });
    expect(urlWithPhone).toBe("https://wa.me/34612345678?text=%C2%A1Hola!");

    const urlWithoutPhone = generateWhatsAppInquiryUrl({
      phone: null,
      text: "¡Hola!",
    });
    expect(urlWithoutPhone).toBe("https://api.whatsapp.com/send?text=%C2%A1Hola!");
  });
});
