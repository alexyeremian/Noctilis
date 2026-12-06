/**
 * Architecture modulaire de paiement (Stripe Checkout / PaymentIntents / Connect).
 *
 * Prête pour activer le paiement en ligne d'acompte (30 %) après validation
 * technique du devis.
 */

export interface PaymentSchedule {
  currency: "EUR";
  indicativeTotalEur: number | null;
  depositRatePercent: number;
  depositAmountEur: number | null;
  balanceAmountEur: number | null;
  balanceDueDaysBeforeEvent: number;
  providerMode: "stripe_ready_quote_first";
}

export interface CheckoutSessionDraft {
  bookingReference: string;
  amountCents: number;
  currency: "EUR";
  customerEmail: string;
  description: string;
  idempotencyKey: string;
  status: "awaiting_quote_validation";
  nextActionLabel: string;
}

export interface PaymentGateway {
  readonly name: string;
  buildSchedule(priceFromEur: number | null): PaymentSchedule;
  prepareDepositDraft(params: {
    bookingReference: string;
    customerEmail: string;
    showTitle: string;
    depositAmountEur: number;
  }): CheckoutSessionDraft;
}

class StripeModularGateway implements PaymentGateway {
  readonly name = "stripe";

  buildSchedule(priceFromEur: number | null): PaymentSchedule {
    const depositRatePercent = 30;

    if (priceFromEur === null || priceFromEur <= 0) {
      return {
        currency: "EUR",
        indicativeTotalEur: null,
        depositRatePercent,
        depositAmountEur: null,
        balanceAmountEur: null,
        balanceDueDaysBeforeEvent: 15,
        providerMode: "stripe_ready_quote_first",
      };
    }

    const depositAmountEur = Math.round(
      (priceFromEur * depositRatePercent) / 100
    );
    const balanceAmountEur = priceFromEur - depositAmountEur;

    return {
      currency: "EUR",
      indicativeTotalEur: priceFromEur,
      depositRatePercent,
      depositAmountEur,
      balanceAmountEur,
      balanceDueDaysBeforeEvent: 15,
      providerMode: "stripe_ready_quote_first",
    };
  }

  prepareDepositDraft(params: {
    bookingReference: string;
    customerEmail: string;
    showTitle: string;
    depositAmountEur: number;
  }): CheckoutSessionDraft {
    return {
      bookingReference: params.bookingReference,
      amountCents: params.depositAmountEur * 100,
      currency: "EUR",
      customerEmail: params.customerEmail,
      description: `Acompte 30 % — ${params.showTitle} (${params.bookingReference})`,
      idempotencyKey: `deposit_${params.bookingReference}`,
      status: "awaiting_quote_validation",
      nextActionLabel:
        "Lien de paiement sécurisé Stripe envoyé après validation technique du devis",
    };
  }
}

export const paymentGateway: PaymentGateway = new StripeModularGateway();
