import { getDb } from '../db/database.js';
import { getAnalyticsSummary, getMerchantBusinessId } from './cashflowService.js';
import { evaluateEligibility } from './eligibilityEngine.js';
function extractAmount(text) {
    const lower = text.toLowerCase().replace(/,/g, '');
    const hazaarMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:hazaar|hajar|k|thousand)/);
    if (hazaarMatch) {
        return Math.round(parseFloat(hazaarMatch[1]) * 1000);
    }
    const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac)/);
    if (lakhMatch) {
        return Math.round(parseFloat(lakhMatch[1]) * 100000);
    }
    const numMatch = lower.match(/(?:₹|rs\.?|inr)?\s*(\d{4,6})/);
    if (numMatch) {
        return parseInt(numMatch[1], 10);
    }
    return undefined;
}
function extractTenureMonths(text) {
    const lower = text.toLowerCase();
    const match = lower.match(/(\d+)\s*(?:month|months|mahine|mahina|m\b)/);
    if (match)
        return parseInt(match[1], 10);
    if (/\b(?:3|teen)\b/.test(lower))
        return 3;
    if (/\b(?:6|chhah|che)\b/.test(lower))
        return 6;
    if (/\b(?:12|ek saal|1 year)\b/.test(lower))
        return 12;
    return undefined;
}
function extractPurpose(text) {
    const lower = text.toLowerCase();
    if (/stock|maal|inventory|samaan|kharid/.test(lower))
        return 'STOCK_PURCHASE';
    if (/renovat|dukaan|shop|repair|paint|interior/.test(lower))
        return 'SHOP_RENOVATION';
    if (/equip|fridge|freezer|pos|machine|scale/.test(lower))
        return 'EQUIPMENT_PURCHASE';
    if (/season|festival|diwali|holi/.test(lower))
        return 'SEASONAL_FUNDING';
    if (/emerg|urgent|medical/.test(lower))
        return 'EMERGENCY_EXPENSE';
    if (/working capital|cash flow|kharch/.test(lower))
        return 'WORKING_CAPITAL';
    return undefined;
}
function detectIntent(text, ctx) {
    const lower = text.toLowerCase();
    if (/human|agent|support|complaint|helpline|baat karni/.test(lower))
        return 'HUMAN_SUPPORT';
    if (/claim status|mera claim|claim kahan/.test(lower))
        return 'CLAIM_STATUS';
    if (/claim|nuksan|damage|chori|aag|theft|fire/.test(lower) && !/insurance|bima/.test(lower)) {
        return 'CLAIM_REGISTRATION';
    }
    if (/insurance|bima|suraksha|cover|protect/.test(lower))
        return 'INSURANCE_DISCOVERY';
    if (/loan status|application status|mera loan|track/.test(lower))
        return 'LOAN_STATUS';
    if (/emi|repay kiya|outstanding|balance|next emi|kist/.test(lower))
        return 'REPAYMENT_STATUS';
    if (/jaldi repay|foreclos|prepay|early/.test(lower))
        return 'LOAN_CALCULATION';
    if (/confirm|submit|apply|haan kar do|aage badhao/.test(lower) && ctx.amount)
        return 'LOAN_APPLICATION';
    if (/loan|udhaar|paisa|rupaye|chahiye|credit|funding|finance/.test(lower))
        return 'LOAN_DISCOVERY';
    if (/aaj|today/.test(lower) && /sale|collection|kamai/.test(lower))
        return 'DAILY_COLLECTIONS';
    if (/mahine|month/.test(lower) && /sale|collection|kamai/.test(lower))
        return 'MONTHLY_COLLECTIONS';
    if (/compare|comparison|pichle|badhi|kam hui|trend/.test(lower))
        return 'SALES_COMPARISON';
    if (/sale|sales|business|performance|collection|dukaan|samjhao|average|best/.test(lower)) {
        return 'BUSINESS_ANALYTICS';
    }
    // If we were waiting for a follow-up answer in a loan flow
    if (ctx.awaitingField === 'purpose' || ctx.awaitingField === 'tenure') {
        return 'LOAN_DISCOVERY';
    }
    return 'BUSINESS_ANALYTICS';
}
export function processConversationTurn(params) {
    const { merchantId, merchantName, language, message, context } = params;
    const firstName = merchantName.split(' ')[0] || 'Ji';
    const db = getDb();
    const businessId = getMerchantBusinessId(merchantId);
    if (!businessId) {
        throw new Error('Business not found');
    }
    const summary = getAnalyticsSummary(businessId);
    const intent = detectIntent(message, context);
    const extractedAmount = extractAmount(message);
    const extractedTenure = extractTenureMonths(message);
    const extractedPurpose = extractPurpose(message);
    const updatedContext = {
        ...context,
        amount: extractedAmount ?? context.amount,
        tenureMonths: extractedTenure ?? context.tenureMonths,
        purpose: extractedPurpose ?? context.purpose,
        frequency: context.frequency ?? 'MONTHLY',
    };
    const entities = {};
    if (extractedAmount)
        entities.amount = extractedAmount;
    if (extractedTenure)
        entities.tenureMonths = extractedTenure;
    if (extractedPurpose)
        entities.purpose = extractedPurpose;
    const isEn = language === 'en';
    const isMr = language === 'mr';
    // 1. DAILY COLLECTIONS
    if (intent === 'DAILY_COLLECTIONS') {
        const diff = summary.todayVsYesterdayDiff;
        const diffText = diff >= 0
            ? isEn
                ? `₹${diff.toLocaleString('en-IN')} more than yesterday`
                : `kal ke comparison mein ₹${diff.toLocaleString('en-IN')} zyada hai`
            : isEn
                ? `₹${Math.abs(diff).toLocaleString('en-IN')} less than yesterday`
                : `kal ke comparison mein ₹${Math.abs(diff).toLocaleString('en-IN')} kam hai`;
        const reply = isEn
            ? `${firstName} ji, your total digital collection today is ₹${summary.todayTotal.toLocaleString('en-IN')}, which is ${diffText}.`
            : isMr
                ? `${firstName} ji, aajchi tumchi digital collection ₹${summary.todayTotal.toLocaleString('en-IN')} aahe.`
                : `${firstName} ji, aaj aapki total digital collection ₹${summary.todayTotal.toLocaleString('en-IN')} hai. Ye ${diffText}.`;
        return {
            reply,
            intent,
            entities,
            updatedContext,
            card: {
                type: 'ANALYTICS_CARD',
                title: isEn ? "Today's Collection Summary (Simulated)" : 'Aaj ki Collection Summary (Simulated)',
                data: {
                    todayTotal: summary.todayTotal,
                    yesterdayTotal: summary.yesterdayTotal,
                    dailyAverage30d: summary.dailyAverage30d,
                    thisMonthTotal: summary.thisMonthTotal,
                },
            },
        };
    }
    // 2. BUSINESS ANALYTICS / MONTHLY / COMPARISON
    if (intent === 'BUSINESS_ANALYTICS' || intent === 'MONTHLY_COLLECTIONS' || intent === 'SALES_COMPARISON') {
        const trendWord = summary.monthOverMonthPct >= 0
            ? isEn
                ? `up by ${summary.monthOverMonthPct}%`
                : `${summary.monthOverMonthPct}% badhi hain`
            : isEn
                ? `down by ${Math.abs(summary.monthOverMonthPct)}%`
                : `${Math.abs(summary.monthOverMonthPct)}% kam hui hain`;
        const reply = isEn
            ? `${firstName} ji, in the last 30 days your digital collections are ₹${summary.thisMonthTotal.toLocaleString('en-IN')} across ${summary.totalTransactions30d} transactions (daily average ₹${summary.dailyAverage30d.toLocaleString('en-IN')}). Sales are ${trendWord} compared to last month. Would you like to understand your cash flow or explore working capital options?`
            : isMr
                ? `${firstName} ji, gelya 30 divsat tumchi digital collection ₹${summary.thisMonthTotal.toLocaleString('en-IN')} aahe (sarāsari ₹${summary.dailyAverage30d.toLocaleString('en-IN')}/divas).`
                : `${firstName} ji, pichle 30 dino mein aapki total digital collection ₹${summary.thisMonthTotal.toLocaleString('en-IN')} rahi hai (${summary.totalTransactions30d} transactions, daily average ₹${summary.dailyAverage30d.toLocaleString('en-IN')}). Pichle mahine ke comparison mein sales ${trendWord}. Kya aap apna cash flow samajhna chahenge?`;
        return {
            reply,
            intent,
            entities,
            updatedContext,
            card: {
                type: 'ANALYTICS_CARD',
                title: isEn ? '30-Day Business Performance (Simulated)' : '30-Day Business Performance (Simulated)',
                data: {
                    thisMonthTotal: summary.thisMonthTotal,
                    dailyAverage30d: summary.dailyAverage30d,
                    monthOverMonthPct: summary.monthOverMonthPct,
                    activeDays30d: summary.activeDays30d,
                    bestDay: summary.bestDay,
                },
            },
        };
    }
    // 3. LOAN DISCOVERY & CALCULATION
    if (intent === 'LOAN_DISCOVERY' || intent === 'LOAN_CALCULATION') {
        if (/jaldi repay|foreclos|prepay|early/.test(message.toLowerCase())) {
            const reply = isEn
                ? `In our simulated Vyapar Working Capital Lite offer, there are zero foreclosure charges after 30 days. You can repay early without extra penalty (illustrative terms). Would you like to review and submit this application?`
                : `Hamare simulated Vyapar Working Capital Lite offer mein 30 dino ke baad zero foreclosure charges hain. Aap bina extra penalty ke jaldi repay kar sakte hain (illustrative terms). Kya aap application review karna chahenge?`;
            return { reply, intent: 'LOAN_CALCULATION', entities, updatedContext };
        }
        if (!updatedContext.amount) {
            updatedContext.awaitingField = 'purpose';
            return {
                reply: isEn
                    ? `${firstName} ji, how much funding are you looking for, and for what business purpose (e.g., stock purchase, shop renovation)?`
                    : `${firstName} ji, aapko kitne rupaye ki zaroorat hai aur kis kaam ke liye (jaise stock purchase ya dukaan renovation)?`,
                intent,
                entities,
                updatedContext,
            };
        }
        if (!updatedContext.purpose) {
            updatedContext.awaitingField = 'purpose';
            return {
                reply: isEn
                    ? `Got it, ₹${updatedContext.amount.toLocaleString('en-IN')}. What is the purpose of this funding — stock purchase, shop renovation, or equipment?`
                    : `Samajh gaya, ₹${updatedContext.amount.toLocaleString('en-IN')}. Aapko ye amount kis kaam ke liye chahiye — stock purchase, shop renovation ya kisi aur business requirement ke liye?`,
                intent,
                entities,
                updatedContext,
            };
        }
        if (!updatedContext.tenureMonths) {
            updatedContext.awaitingField = 'tenure';
            return {
                reply: isEn
                    ? `Understood, ₹${updatedContext.amount.toLocaleString('en-IN')} for ${updatedContext.purpose.replace('_', ' ').toLowerCase()}. In how many months would you prefer to repay (e.g., 3, 6, or 12 months)?`
                    : `Bilkul ${firstName} ji. Aapko ${updatedContext.purpose.replace('_', ' ').toLowerCase()} ke liye ₹${updatedContext.amount.toLocaleString('en-IN')} chahiye. Aap kitne mahine mein repay karna prefer karenge (jaise 3, 6 ya 12 mahine)?`,
                intent,
                entities,
                updatedContext,
            };
        }
        // All required entities present -> run deterministic eligibility & loan calculation
        updatedContext.awaitingField = 'confirmation';
        const evalResult = evaluateEligibility({
            merchantId,
            requestedAmount: updatedContext.amount,
            tenureMonths: updatedContext.tenureMonths,
            frequency: updatedContext.frequency || 'MONTHLY',
            purpose: updatedContext.purpose,
        });
        const bestOffer = evalResult.offers.find((o) => o.eligibleInSimulation && o.calculation);
        if (!bestOffer || !bestOffer.calculation) {
            return {
                reply: isEn
                    ? `Based on your simulated monthly collections of ₹${evalResult.merchantSummary.monthlyCollections.toLocaleString('en-IN')}, the indicative limit is ₹${evalResult.maxIndicativeLimit.toLocaleString('en-IN')}. Please try a lower amount or different tenure.`
                    : `Aapki simulated monthly collection ₹${evalResult.merchantSummary.monthlyCollections.toLocaleString('en-IN')} ke hisaab se indicative limit ₹${evalResult.maxIndicativeLimit.toLocaleString('en-IN')} hai. Kripya kam amount ya alag tenure try karein.`,
                intent,
                entities,
                updatedContext,
            };
        }
        updatedContext.selectedProductId = bestOffer.productId;
        const c = bestOffer.calculation;
        const reply = isEn
            ? `An illustrative funding option (${bestOffer.productName}) is available for ₹${c.principal.toLocaleString('en-IN')} over ${c.tenureMonths} months at ${c.annualInterestRate}% p.a. (${c.interestType}). Total repayment is ₹${c.totalRepayment.toLocaleString('en-IN')} (₹${c.instalmentAmount.toLocaleString('en-IN')}/month, plus ₹${c.processingFee.toLocaleString('en-IN')} processing fee). Say "Confirm" or click Review & Apply to proceed.`
            : `Aapke liye ek illustrative funding option (${bestOffer.productName}) available hai: ₹${c.principal.toLocaleString('en-IN')}, ${c.tenureMonths} mahine ke liye ${c.annualInterestRate}% p.a. (${c.interestType}) par. Total repayment ₹${c.totalRepayment.toLocaleString('en-IN')} hoga (₹${c.instalmentAmount.toLocaleString('en-IN')}/mahina, aur ₹${c.processingFee.toLocaleString('en-IN')} processing fee). Aage badhne ke liye "Confirm" bolein ya Review button dabayein.`;
        return {
            reply,
            intent: 'LOAN_CALCULATION',
            entities,
            updatedContext,
            card: {
                type: 'LOAN_OFFER_CARD',
                title: `${bestOffer.productName} (Illustrative)`,
                data: {
                    productId: bestOffer.productId,
                    partnerName: bestOffer.partnerName,
                    principal: c.principal,
                    tenureMonths: c.tenureMonths,
                    annualInterestRate: c.annualInterestRate,
                    interestType: c.interestType,
                    processingFee: c.processingFee,
                    totalRepayment: c.totalRepayment,
                    instalmentAmount: c.instalmentAmount,
                    purpose: updatedContext.purpose,
                },
            },
        };
    }
    // 4. LOAN STATUS
    if (intent === 'LOAN_STATUS') {
        const apps = db
            .prepare(`SELECT reference_number, requested_amount, status, created_at
         FROM loan_applications WHERE merchant_id = ? ORDER BY created_at DESC LIMIT 3`)
            .all(merchantId);
        if (apps.length === 0) {
            return {
                reply: isEn
                    ? 'You have no loan applications yet. Would you like to explore illustrative business loan options?'
                    : 'Aapka abhi koi loan application nahi hai. Kya aap illustrative business loan options dekhna chahenge?',
                intent,
                entities,
                updatedContext,
            };
        }
        const latest = apps[0];
        return {
            reply: isEn
                ? `Your latest application ${latest.reference_number} for ₹${latest.requested_amount.toLocaleString('en-IN')} is currently "${latest.status}".`
                : `Aapka latest application ${latest.reference_number} (₹${latest.requested_amount.toLocaleString('en-IN')}) abhi "${latest.status}" stage mein hai.`,
            intent,
            entities,
            updatedContext,
            card: {
                type: 'APPLICATION_STATUS_CARD',
                title: 'Loan Application Status (Simulated)',
                data: latest,
            },
        };
    }
    // 5. REPAYMENT STATUS
    if (intent === 'REPAYMENT_STATUS') {
        const paidRow = db
            .prepare('SELECT COALESCE(SUM(amount_paid), 0) as total_paid FROM repayment_records WHERE merchant_id = ?')
            .get(merchantId);
        const nextSched = db
            .prepare(`SELECT rs.due_date, rs.total_due, la.reference_number
         FROM repayment_schedules rs
         JOIN loan_applications la ON rs.application_id = la.id
         WHERE la.merchant_id = ? AND rs.status IN ('UPCOMING', 'PENDING')
         ORDER BY rs.due_date ASC LIMIT 1`)
            .get(merchantId);
        const reply = nextSched
            ? isEn
                ? `You have repaid ₹${Math.round(paidRow.total_paid).toLocaleString('en-IN')} so far. Your next simulated instalment of ₹${nextSched.total_due.toLocaleString('en-IN')} (${nextSched.reference_number}) is due on ${nextSched.due_date}.`
                : `Aapne ab tak ₹${Math.round(paidRow.total_paid).toLocaleString('en-IN')} repay kiya hai. Aapki next simulated EMI ₹${nextSched.total_due.toLocaleString('en-IN')} (${nextSched.reference_number}) ${nextSched.due_date} ko due hai.`
            : isEn
                ? `You have repaid ₹${Math.round(paidRow.total_paid).toLocaleString('en-IN')} and have no upcoming instalments.`
                : `Aapne ab tak ₹${Math.round(paidRow.total_paid).toLocaleString('en-IN')} repay kiya hai aur koi upcoming EMI nahi hai.`;
        return { reply, intent, entities, updatedContext };
    }
    // 6. INSURANCE DISCOVERY
    if (intent === 'INSURANCE_DISCOVERY') {
        const products = db.prepare('SELECT id, product_name, category, coverage_amount, monthly_premium FROM insurance_products').all();
        return {
            reply: isEn
                ? `We have illustrative shop, stock, and equipment protection plans starting at ₹110/month. You can compare coverage and exclusions on the Business Insurance page.`
                : `Hamare paas dukaan, stock aur equipment protection ke illustrative plans ₹110/mahine se shuru hote hain. Aap Business Insurance page par coverage aur exclusions compare kar sakte hain.`,
            intent,
            entities,
            updatedContext,
            card: {
                type: 'INSURANCE_CARD',
                title: 'Illustrative Business Protection Plans',
                data: { products },
            },
        };
    }
    // 7. HUMAN SUPPORT
    return {
        reply: isEn
            ? `I have noted your request for human support. You can also raise a support ticket from your Profile or Applications page.`
            : `Maine aapki human support request note kar li hai. Aap Profile ya Applications page se bhi support ticket raise kar sakte hain.`,
        intent: 'HUMAN_SUPPORT',
        entities,
        updatedContext,
    };
}
