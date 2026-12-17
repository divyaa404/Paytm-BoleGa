function round2(n) {
    return Math.round(n * 100) / 100;
}
function getInstalmentsCount(tenureMonths, frequency) {
    if (frequency === 'DAILY')
        return tenureMonths * 30;
    if (frequency === 'WEEKLY')
        return tenureMonths * 4;
    return tenureMonths;
}
function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
}
export function calculateLoan(input, startDate = new Date()) {
    const { principal, tenureMonths, annualInterestRate, interestType, processingFeePct, frequency } = input;
    if (principal <= 0)
        throw new Error('Principal must be greater than 0');
    if (tenureMonths <= 0)
        throw new Error('Tenure must be greater than 0');
    if (annualInterestRate < 0)
        throw new Error('Interest rate cannot be negative');
    const numberOfInstalments = getInstalmentsCount(tenureMonths, frequency);
    const processingFee = round2((principal * processingFeePct) / 100);
    const schedule = [];
    let totalInterest = 0;
    let instalmentAmount = 0;
    if (interestType === 'FLAT') {
        totalInterest = round2(principal * (annualInterestRate / 100) * (tenureMonths / 12));
        const totalPayable = round2(principal + totalInterest);
        instalmentAmount = round2(totalPayable / numberOfInstalments);
        const principalPerInst = round2(principal / numberOfInstalments);
        const interestPerInst = round2(totalInterest / numberOfInstalments);
        for (let i = 1; i <= numberOfInstalments; i++) {
            const daysOffset = frequency === 'DAILY' ? i : frequency === 'WEEKLY' ? i * 7 : i * 30;
            const isLast = i === numberOfInstalments;
            const pComp = isLast
                ? round2(principal - principalPerInst * (numberOfInstalments - 1))
                : principalPerInst;
            const iComp = isLast
                ? round2(totalInterest - interestPerInst * (numberOfInstalments - 1))
                : interestPerInst;
            schedule.push({
                instalmentNumber: i,
                dueDate: addDays(startDate, daysOffset),
                principalComponent: pComp,
                interestComponent: iComp,
                totalDue: round2(pComp + iComp),
            });
        }
    }
    else {
        // REDUCING balance
        const periodsPerYear = frequency === 'DAILY' ? 360 : frequency === 'WEEKLY' ? 48 : 12;
        const ratePerPeriod = annualInterestRate / 100 / periodsPerYear;
        if (ratePerPeriod === 0) {
            instalmentAmount = round2(principal / numberOfInstalments);
        }
        else {
            const factor = Math.pow(1 + ratePerPeriod, numberOfInstalments);
            instalmentAmount = round2((principal * ratePerPeriod * factor) / (factor - 1));
        }
        let remainingPrincipal = principal;
        for (let i = 1; i <= numberOfInstalments; i++) {
            const daysOffset = frequency === 'DAILY' ? i : frequency === 'WEEKLY' ? i * 7 : i * 30;
            const interestComp = round2(remainingPrincipal * ratePerPeriod);
            const isLast = i === numberOfInstalments;
            const principalComp = isLast
                ? round2(remainingPrincipal)
                : round2(instalmentAmount - interestComp);
            const totalDue = round2(principalComp + interestComp);
            totalInterest = round2(totalInterest + interestComp);
            remainingPrincipal = round2(remainingPrincipal - principalComp);
            schedule.push({
                instalmentNumber: i,
                dueDate: addDays(startDate, daysOffset),
                principalComponent: principalComp,
                interestComponent: interestComp,
                totalDue,
            });
        }
    }
    const totalRepayment = round2(principal + totalInterest);
    const totalBorrowingCost = round2(totalInterest + processingFee);
    const explanation = interestType === 'FLAT'
        ? `Calculated using Flat Interest (${annualInterestRate}% p.a. on full ₹${principal.toLocaleString('en-IN')} principal over ${tenureMonths} months). Processing fee of ₹${processingFee.toLocaleString('en-IN')} (${processingFeePct}%) is charged separately.`
        : `Calculated using Reducing-Balance Interest (${annualInterestRate}% p.a. on outstanding principal over ${numberOfInstalments} ${frequency.toLowerCase()} instalments). Processing fee of ₹${processingFee.toLocaleString('en-IN')} (${processingFeePct}%) is charged separately.`;
    return {
        principal,
        tenureMonths,
        annualInterestRate,
        interestType,
        processingFeePct,
        processingFee,
        frequency,
        numberOfInstalments,
        instalmentAmount,
        totalInterest,
        totalRepayment,
        totalBorrowingCost,
        explanation,
        schedule,
    };
}
