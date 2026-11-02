/**
 * Spanish Landlord Inquiry Generator & Solvency Dossier Template Engine
 * Pure domain generator creating personalized Spanish contact messages
 * across multiple tones (formal agency, warm professional, WhatsApp quick)
 * with couple profile, employment stability, solvency badges, and pet passport guarantee.
 */

export type InquiryTone = "formal" | "warm_professional" | "whatsapp_quick";

export interface CoupleProfile {
  patrykName: string;
  patrykRole: string;
  patrykContract: string;
  marlenaName: string;
  marlenaRole: string;
  marlenaContract: string;
  hasStableIncome: boolean;
  solvencyDtiPercentage?: number;
  isDossierReady: boolean;
  depositReady: boolean;
}

export interface PetProfile {
  species: "gato";
  count: number;
  description: string;
  hasEuPassport: boolean;
  hasMicrochip: boolean;
  isVaccinated: boolean;
}

export interface PropertyInquiryContext {
  title: string;
  price: number;
  neighborhood?: string;
  district?: string;
  address?: string;
  referenceCode?: string;
  source?: string;
  sourceUrl?: string;
  agentName?: string;
  agentPhone?: string;
}

export interface LandlordInquiryOptions {
  tone: InquiryTone;
  targetMoveInDate?: string;
  includePet?: boolean;
  includeSolvencyDossier?: boolean;
  includeFinancialBadges?: boolean;
  viewingPreference?: "presencial" | "videollamada" | "ambas";
  senderName?: "Patryk" | "Marlena" | "Patryk y Marlena";
  senderPhone?: string;
  senderEmail?: string;
}

export interface LandlordInquiryResult {
  subject: string;
  greeting: string;
  body: string;
  fullMessage: string;
  whatsappUrl: string;
  idealistaMessage: string;
}

export const DEFAULT_COUPLE_PROFILE: CoupleProfile = {
  patrykName: "Patryk",
  patrykRole: "Senior Software Engineer",
  patrykContract:
    "Ingeniero de software sénior con contrato indefinido en empresa tecnológica europea (trabajo 100% en remoto)",
  marlenaName: "Marlena",
  marlenaRole: "Operations Specialist",
  marlenaContract:
    "Especialista en operaciones y gestión empresarial en remoto",
  hasStableIncome: true,
  solvencyDtiPercentage: 28,
  isDossierReady: true,
  depositReady: true,
};

export const DEFAULT_PET_PROFILE: PetProfile = {
  species: "gato",
  count: 1,
  description:
    "Un gato adulto esterilizado, extremadamente tranquilo, limpio y acostumbrado a vivir en piso sin causar ningún desperfecto",
  hasEuPassport: true,
  hasMicrochip: true,
  isVaccinated: true,
};

/**
 * Sanitizes phone numbers for WhatsApp API links.
 */
export function sanitizePhoneNumber(phone?: string | null): string {
  if (!phone) return "";
  const cleaned = phone.replace(/[^\d+]/g, "").replace(/^00/, "+");
  return cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;
}

/**
 * Generates WhatsApp click-to-chat URL with percent-encoded text.
 */
export function generateWhatsAppInquiryUrl(params: {
  phone?: string | null;
  text: string;
}): string {
  const phone = sanitizePhoneNumber(params.phone);
  const encodedText = encodeURIComponent(params.text);

  if (phone) {
    return `https://wa.me/${phone}?text=${encodedText}`;
  }
  return `https://api.whatsapp.com/send?text=${encodedText}`;
}

interface TemplateContext {
  property: PropertyInquiryContext;
  options: LandlordInquiryOptions;
  couple: CoupleProfile;
  pet: PetProfile;
  propTitle: string;
  neighborhood: string;
  priceDisplay: string;
  moveInDate: string;
  sender: string;
  includePet: boolean;
  includeDossier: boolean;
}

function formatFormalInquiry(ctx: TemplateContext): LandlordInquiryResult {
  const { property, options, couple, pet, propTitle, neighborhood, priceDisplay, moveInDate, sender, includePet, includeDossier } = ctx;

  const subject = `Solicitud de visita e información: ${propTitle} (${neighborhood})`;
  const greeting = property.agentName
    ? `Estimado/a ${property.agentName}:`
    : "Estimado/a responsable de gestión de alquileres:";

  let body = `Le escribo en relación con el piso publicado en ${neighborhood} (${priceDisplay}), del cual estamos sumamente interesados en concertar una visita con vistas a un contrato de arrendamiento de larga duración (vivienda habitual).\n\n`;

  body += `Somos una pareja de profesionales de la Unión Europea (Patryk y Marlena) trasladándonos a Valencia por motivos de proyecto de vida estable:\n`;
  body += `• ${couple.patrykName}: ${couple.patrykContract}.\n`;
  body += `• ${couple.marlenaName}: ${couple.marlenaContract}.\n\n`;

  if (includeDossier) {
    body += `Garantías y Solvencia Económica:\n`;
    body += `• Disponemos de un ratio de endeudamiento inferior al 30% sobre nuestros ingresos netos demostrables.\n`;
    body += `• Tenemos preparada la documentación completa para solicitar el Seguro de Impago (contratos de trabajo, nóminas/facturación, declaraciones fiscales IRPF y certificados bancarios comunitarios).\n`;
    body += `• Plena disponibilidad para transferencia inmediata de fianza legal (1 mes) y garantía adicional según la LAU.\n\n`;
  }

  if (includePet) {
    body += `Mascota:\n`;
    body += `• Convivimos con ${pet.description}. Cuenta con Pasaporte Veterinario Europeo, microchip homologado ISO y vacunación antirrábica al día.\n\n`;
  }

  body += `Nuestra fecha prevista de entrada es para ${moveInDate}. Quisiéramos consultar su disponibilidad para realizar una visita (${options.viewingPreference || "presencial o inicial por videollamada"}).\n\n`;
  body += `Agradecemos de antemano su atención y quedamos a su entera disposición para aportar cualquier documentación adicional.\n\n`;
  body += `Atentamente,\n${sender}`;

  const fullMessage = `${greeting}\n\n${body}`;
  const whatsappUrl = generateWhatsAppInquiryUrl({
    phone: property.agentPhone,
    text: fullMessage,
  });

  return { subject, greeting, body, fullMessage, whatsappUrl, idealistaMessage: fullMessage };
}

function formatWhatsAppQuickInquiry(ctx: TemplateContext): LandlordInquiryResult {
  const { property, moveInDate, sender, neighborhood, priceDisplay, includePet, includeDossier } = ctx;

  const subject = `Interés en piso ${neighborhood}`;
  const greeting = property.agentName ? `¡Hola ${property.agentName}! 👋` : "¡Hola! 👋";

  let body = `Te escribo por el piso en *${neighborhood}* (${priceDisplay}): ${property.sourceUrl || ""}\n\n`;
  body += `Somos una pareja profesional (Senior Software Engineer + Operations Specialist) con ingresos estables y demostrables en remoto:\n`;

  if (includeDossier) {
    body += `• *Solvencia*: Dossier completo listo para Seguro de Impago (DTI < 30%)\n`;
    body += `• *Fianza*: Disponibilidad para fianza inmediata\n`;
  }

  if (includePet) {
    body += `• *Mascota*: 1 gato esterilizado, muy tranquilo, con Pasaporte Europeo y microchip\n`;
  }

  body += `• *Entrada*: ${moveInDate}\n\n`;
  body += `¿Cuándo sería posible coordinar una visita (presencial o videollamada)? ¡Muchas gracias!\n`;
  body += `${sender}`;

  const fullMessage = `${greeting}\n\n${body}`;
  const whatsappUrl = generateWhatsAppInquiryUrl({
    phone: property.agentPhone,
    text: fullMessage,
  });

  return { subject, greeting, body, fullMessage, whatsappUrl, idealistaMessage: fullMessage };
}

function formatWarmProfessionalInquiry(ctx: TemplateContext): LandlordInquiryResult {
  const { property, neighborhood, priceDisplay, moveInDate, sender, includePet, includeDossier } = ctx;

  const subject = `Interesados en el piso en ${neighborhood} - Pareja profesional con solvencia contrastada`;
  const greeting = property.agentName ? `Hola ${property.agentName},` : "Hola buenas tardes,";

  let body = `Nos ponemos en contacto contigo porque nos ha encantado vuestro piso en ${neighborhood} (${priceDisplay}) y nos encaja perfectamente para alquilar a largo plazo como vivienda habitual.\n\n`;

  body += `Te contamos un poco sobre nosotros: somos una pareja de profesionales de la UE (Senior Software Engineer y Especialista en Operaciones) con ingresos estables y trabajo en remoto. Buscamos un hogar cuidado para establecernos en Valencia.\n\n`;

  if (includeDossier) {
    body += `Garantías y documentación:\n`;
    body += `• Tenemos preparado el dossier documental completo para cualquier filtro o Seguro de Impago (contratos, extractos bancarios y declaraciones de ingresos).\n`;
    body += `• Solvencia holgada (tasa de esfuerzo inferior al 30%) y total agilidad para la fianza.\n\n`;
  }

  if (includePet) {
    body += `Sobre nuestra mascota:\n`;
    body += `• Tenemos un gato adulto esterilizado, muy tranquilo y educado, con pasaporte veterinario de la UE y microchip al día.\n\n`;
  }

  body += `Nuestra intención de entrada sería para ${moveInDate}. ¿Habría posibilidad de concertar una visita para poder conocer el inmueble?\n\n`;
  body += `Muchas gracias por tu tiempo y quedamos atentos a tu respuesta.\n\n`;
  body += `Un saludo cordial,\n${sender}`;

  const fullMessage = `${greeting}\n\n${body}`;
  const whatsappUrl = generateWhatsAppInquiryUrl({
    phone: property.agentPhone,
    text: fullMessage,
  });

  return { subject, greeting, body, fullMessage, whatsappUrl, idealistaMessage: fullMessage };
}

/**
 * Pure domain generator for Spanish landlord contact messages.
 */
export function generateLandlordInquiry(
  property: PropertyInquiryContext,
  options: LandlordInquiryOptions,
  couple: CoupleProfile = DEFAULT_COUPLE_PROFILE,
  pet: PetProfile = DEFAULT_PET_PROFILE
): LandlordInquiryResult {
  const tone = options.tone || "warm_professional";
  const propTitle = property.title || "vivienda en alquiler";
  const neighborhood = property.neighborhood || "Valencia";
  const priceDisplay = property.price > 0 ? `€${property.price}/mes` : "el precio publicado";
  const moveInDate = options.targetMoveInDate || "Noviembre 2026 (con flexibilidad)";
  const sender = options.senderName || "Patryk y Marlena";

  const context: TemplateContext = {
    property,
    options,
    couple,
    pet,
    propTitle,
    neighborhood,
    priceDisplay,
    moveInDate,
    sender,
    includePet: options.includePet ?? true,
    includeDossier: options.includeSolvencyDossier ?? true,
  };

  if (tone === "formal") {
    return formatFormalInquiry(context);
  }
  if (tone === "whatsapp_quick") {
    return formatWhatsAppQuickInquiry(context);
  }
  return formatWarmProfessionalInquiry(context);
}
