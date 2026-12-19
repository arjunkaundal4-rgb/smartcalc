"use strict";

const MONEY = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2
});
const NUMBER = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

function assertRange(label, value, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(label + " must be between " + min + " and " + max + ".");
  }
}
function monthsFromYears(years, allowFraction = true) {
  assertRange("Investment or loan period", years, allowFraction ? 0.083333 : 1, 100);
  return Math.max(1, Math.round(years * 12));
}
function monthlyRateFromAnnualPercent(rate) {
  assertRange("Annual interest or return rate", rate, 0, 100);
  return rate / 1200;
}

function calculateEMI(principal, annualRatePercent, years) {
  assertRange("Loan amount", principal, 0.01, 1e12);
  const months = monthsFromYears(years);
  const monthlyRate = monthlyRateFromAnnualPercent(annualRatePercent);
  const emi = monthlyRate === 0
    ? principal / months
    : principal * monthlyRate * Math.pow(1 + monthlyRate, months) /
      (Math.pow(1 + monthlyRate, months) - 1);
  const totalPayment = emi * months;
  return { emi, totalPayment, totalInterest: Math.max(0, totalPayment - principal), months };
}

function calculateSIP(monthlyInvestment, annualReturnPercent, years) {
  assertRange("Monthly investment", monthlyInvestment, 0.01, 1e10);
  const months = monthsFromYears(years);
  const monthlyRate = monthlyRateFromAnnualPercent(annualReturnPercent);
  const invested = monthlyInvestment * months;
  const futureValue = monthlyRate === 0
    ? invested
    : monthlyInvestment * (Math.pow(1 + monthlyRate, months) - 1) / monthlyRate;
  return { futureValue, invested, estimatedGain: Math.max(0, futureValue - invested), months };
}

function calculateStepUpSIP(monthlyInvestment, annualReturnPercent, annualStepUpPercent, years) {
  assertRange("Starting monthly investment", monthlyInvestment, 0.01, 1e10);
  assertRange("Annual SIP increase", annualStepUpPercent, 0, 100);
  assertRange("Investment period in whole years", years, 1, 80);
  if (!Number.isInteger(years)) throw new Error("Step-up SIP period must be a whole number of years.");
  const monthlyRate = monthlyRateFromAnnualPercent(annualReturnPercent);
  let futureValue = 0;
  let invested = 0;
  for (let year = 0; year < years; year += 1) {
    const monthlyContribution = monthlyInvestment * Math.pow(1 + annualStepUpPercent / 100, year);
    for (let month = 1; month <= 12; month += 1) {
      invested += monthlyContribution;
      const remainingMonths = years * 12 - (year * 12 + month);
      futureValue += monthlyContribution * Math.pow(1 + monthlyRate, remainingMonths);
    }
  }
  return {
    futureValue,
    invested,
    estimatedGain: Math.max(0, futureValue - invested),
    finalMonthlyInvestment: monthlyInvestment * Math.pow(1 + annualStepUpPercent / 100, years - 1),
    months: years * 12
  };
}

function calculateCompoundInterest(principal, annualRatePercent, years, frequency) {
  assertRange("Principal amount", principal, 0.01, 1e12);
  assertRange("Time period", years, 0.083333, 100);
  monthlyRateFromAnnualPercent(annualRatePercent);
  if (![1, 2, 4, 12].includes(frequency)) {
    throw new Error("Choose annual, half-yearly, quarterly or monthly compounding.");
  }
  const amount = principal * Math.pow(1 + (annualRatePercent / 100) / frequency, frequency * years);
  return { amount, interest: Math.max(0, amount - principal), principal };
}

function calculateSimpleInterest(principal, annualRatePercent, years) {
  assertRange("Principal amount", principal, 0.01, 1e12);
  assertRange("Time period", years, 1 / 12, 100);
  monthlyRateFromAnnualPercent(annualRatePercent);
  const interest = principal * (annualRatePercent / 100) * years;
  return { amount: principal + interest, interest, principal };
}

function amortizeLoan(principal, monthlyRate, regularEMI, firstPaymentExtra) {
  let balance = principal;
  let interestTotal = 0;
  let paymentMonths = 0;
  const maximumMonths = 1205;
  while (balance > 0.005 && paymentMonths < maximumMonths) {
    const interest = balance * monthlyRate;
    interestTotal += interest;
    const scheduledPayment = regularEMI + (paymentMonths === 0 ? firstPaymentExtra : 0);
    const actualPayment = Math.min(scheduledPayment, balance + interest);
    const principalPaid = actualPayment - interest;
    if (principalPaid <= 0) {
      throw new Error("The EMI is not sufficient to reduce the loan balance.");
    }
    balance = Math.max(0, balance - principalPaid);
    paymentMonths += 1;
  }
  if (balance > 0.005) throw new Error("Unable to complete the repayment estimate. Check the inputs.");
  return { interest: interestTotal, months: paymentMonths };
}

function calculateLoanPrepayment(principal, annualRatePercent, years, extraPayment) {
  assertRange("Outstanding loan amount", principal, 0.01, 1e12);
  const months = monthsFromYears(years);
  const monthlyRate = monthlyRateFromAnnualPercent(annualRatePercent);
  assertRange("One-time prepayment", extraPayment, 0.01, principal);
  const emi = calculateEMI(principal, annualRatePercent, years).emi;
  const withoutPrepayment = amortizeLoan(principal, monthlyRate, emi, 0);
  const withPrepayment = amortizeLoan(principal, monthlyRate, emi, extraPayment);
  return {
    emi,
    interestWithoutPrepayment: withoutPrepayment.interest,
    interestWithPrepayment: withPrepayment.interest,
    interestSaved: Math.max(0, withoutPrepayment.interest - withPrepayment.interest),
    monthsWithoutPrepayment: withoutPrepayment.months,
    monthsWithPrepayment: withPrepayment.months,
    monthsSaved: Math.max(0, withoutPrepayment.months - withPrepayment.months)
  };
}

function renderResult(title, mainValue, rows) {
  const panel = document.getElementById("result-panel");
  const titleElement = document.getElementById("result-title");
  const valueElement = document.getElementById("result-value");
  const rowsElement = document.getElementById("result-rows");
  if (!panel || !titleElement || !valueElement || !rowsElement) return;
  titleElement.textContent = title;
  valueElement.textContent = MONEY.format(mainValue);
  rowsElement.replaceChildren();
  rows.forEach(([label, value]) => {
    const row = document.createElement("div");
    row.className = "result-row";
    const name = document.createElement("span");
    name.textContent = label;
    const result = document.createElement("strong");
    result.textContent = value;
    row.append(name, result);
    rowsElement.append(row);
  });
  panel.hidden = false;
}

function readValue(id) {
  const element = document.getElementById(id);
  return element ? Number(element.value) : NaN;
}
function showError(message) {
  const error = document.getElementById("error");
  if (error) error.textContent = message || "";
}
function runCalculator() {
  showError("");
  try {
    const type = document.body.dataset.calculator;
    if (type === "emi") {
      const r = calculateEMI(readValue("principal"), readValue("rate"), readValue("years"));
      renderResult("Estimated monthly EMI", r.emi, [
        ["Loan amount", MONEY.format(readValue("principal"))],
        ["Total interest", MONEY.format(r.totalInterest)],
        ["Total repayment", MONEY.format(r.totalPayment)],
        ["Number of instalments", r.months + " months"]
      ]);
    } else if (type === "sip") {
      const r = calculateSIP(readValue("monthly"), readValue("rate"), readValue("years"));
      renderResult("Estimated maturity value", r.futureValue, [
        ["Total invested", MONEY.format(r.invested)],
        ["Estimated growth", MONEY.format(r.estimatedGain)],
        ["Number of contributions", r.months + " months"]
      ]);
    } else if (type === "stepup") {
      const r = calculateStepUpSIP(readValue("monthly"), readValue("rate"), readValue("step"), readValue("years"));
      renderResult("Estimated maturity value", r.futureValue, [
        ["Total invested", MONEY.format(r.invested)],
        ["Estimated growth", MONEY.format(r.estimatedGain)],
        ["Monthly SIP in final year", MONEY.format(r.finalMonthlyInvestment)],
        ["Annual SIP increase", NUMBER.format(readValue("step")) + "%"]
      ]);
    } else if (type === "compound") {
      const r = calculateCompoundInterest(readValue("principal"), readValue("rate"), readValue("years"), readValue("frequency"));
      renderResult("Estimated maturity amount", r.amount, [
        ["Principal", MONEY.format(r.principal)],
        ["Compound interest", MONEY.format(r.interest)],
        ["Total amount", MONEY.format(r.amount)]
      ]);
    } else if (type === "simple") {
      const r = calculateSimpleInterest(readValue("principal"), readValue("rate"), readValue("years"));
      renderResult("Total amount", r.amount, [
        ["Principal", MONEY.format(r.principal)],
        ["Simple interest", MONEY.format(r.interest)],
        ["Total amount", MONEY.format(r.amount)]
      ]);
    } else if (type === "prepayment") {
      const r = calculateLoanPrepayment(readValue("principal"), readValue("rate"), readValue("years"), readValue("extra"));
      renderResult("Estimated interest saved", r.interestSaved, [
        ["Regular EMI", MONEY.format(r.emi)],
        ["Interest without prepayment", MONEY.format(r.interestWithoutPrepayment)],
        ["Interest with prepayment", MONEY.format(r.interestWithPrepayment)],
        ["Tenure without prepayment", r.monthsWithoutPrepayment + " months"],
        ["Tenure with prepayment", r.monthsWithPrepayment + " months"],
        ["Months saved", r.monthsSaved + " months"]
      ]);
    }
  } catch (error) {
    showError(error instanceof Error ? error.message : "Please check your inputs and try again.");
  }
}

if (typeof document !== "undefined") {
  const calculateButton = document.getElementById("calculate");
  if (calculateButton) calculateButton.addEventListener("click", runCalculator);
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    calculateEMI, calculateSIP, calculateStepUpSIP,
    calculateCompoundInterest, calculateSimpleInterest, calculateLoanPrepayment
  };
}
