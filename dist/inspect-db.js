"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const pdfQuestions = [
    { num: 1, key: "Alyssa Valdez" },
    { num: 2, key: "undivided parcel of land" },
    { num: 3, key: "kept secret among themselves" },
    { num: 4, key: "Mikee Quintos" },
    { num: 5, key: "Atom Araullo" },
    { num: 6, key: "Hidilyn Diaz" },
    { num: 7, key: "Brent Manalo" },
    { num: 8, key: "develop and sell a single parcel" },
    { num: 9, key: "Belle Mariano" },
    { num: 10, key: "medical supplies" },
    { num: 11, key: "retail pharmacy" },
    { num: 12, key: "agricultural equipment" },
    { num: 13, key: "cold-storage facility" },
    { num: 14, key: "A and B Trading" },
    { num: 15, key: "office supplies for resale" },
    { num: 16, key: "wholesale agricultural-supply business" },
    { num: 17, key: "food-delivery business" },
    { num: 18, key: "fixed term of two years" },
    { num: 19, key: "delivery vehicle" },
    { num: 20, key: "rice-trading business" },
    { num: 21, key: "withdrew ₱100,000.00" },
    { num: 22, key: "partnership capital at ₱900,000.00" },
    { num: 23, key: "printing business" },
    { num: 24, key: "demandable credit of ₱300,000.00" },
    { num: 25, key: "After a disagreement, C expressly withdrew" },
    { num: 26, key: "After a dispute, C expressly withdrew" },
    { num: 27, key: "hardware business" },
    { num: 28, key: "debt to D. After the dissolution" },
    { num: 29, key: "violation of the partnership agreement" },
    { num: 30, key: "commercial laundry service" },
];
async function main() {
    const existingQs = await prisma.question.findMany();
    console.log('Total existing in DB:', existingQs.length);
    const matchedDbIds = new Set();
    for (const pdfQ of pdfQuestions) {
        const match = existingQs.find((eq) => eq.scenario.toLowerCase().includes(pdfQ.key.toLowerCase()));
        if (match) {
            matchedDbIds.add(match.id);
            console.log(`PDF Q${String(pdfQ.num).padStart(2, '0')} -> DB [${match.code}] (id: ${match.id})`);
        }
        else {
            console.log(`PDF Q${String(pdfQ.num).padStart(2, '0')} -> NO MATCH IN DB!`);
        }
    }
    console.log(`\nMatched ${matchedDbIds.size} unique DB records for the 30 PDF questions.`);
}
main().catch(console.error).finally(async () => {
    await prisma.$disconnect();
});
