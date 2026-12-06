# Perpetuo MVP: participant journey, screens v0.1

Date: 23 November 2026. Author: NEOVILI. Status: draft for the developer to build from, and for Milena to validate.

## 1. Purpose

This document gives the full text and behaviour of the five screens of the first Perpetuo pilot. The developer builds the screens from it. The text is the English master; the language of the pilot community is still to be decided, and translation follows that decision.

**Focus question of the pilot:** Should the clothes we give away be sorted and recycled by machines in Switzerland, and under which conditions?

**Decisions already taken**

- The technology under deliberation is automated sorting of used clothing. The digital product passport is the second scenario.
- The question of who pays stays as one item inside the questions.
- One facilitator agent. A human facilitator (Milena) approves every agent text before participants see it.
- Access is by invitation code. The pilot collects no names and no email addresses.
- Target: about 50 participants, about 20 minutes each.

**Items marked [TO FILL] or [TO VERIFY] must be completed before the pilot.**

## 2. Build rules for all screens

- One screen at a time, with a progress indicator (1 of 5 to 5 of 5) and a "Back" button.
- Answers save when the participant moves to the next screen.
- Every screen carries a short footer: "Perpetuo pilot by NEOVILI. Open source. A person approves every text written by the AI."
- Every text written by the agent carries a visible label: "Written by AI, approved by the facilitator".
- The log records, for each agent call: time, model name and version, prompt, output, approval decision and approver. The log starts with the first agent call.

## 3. Screen 1: Welcome and consent

**Title:** Your view on what happens to the clothes we give away

**Text**

Thank you for taking part. This takes about 20 minutes.

Many of us put used clothes in a collection bag or container. New machines can now sort these clothes and turn worn items into new fibre. We would like to know what you think about this, and under which conditions you would support it.

You will read a short briefing, look at two possible futures, and answer a few questions. There are no right or wrong answers.

**How this works**

- You take part with an invitation code. We ask for no name and no email address.
- Your answers are stored in Switzerland with [TO FILL: hosting provider] and kept until [TO FILL: date].
- We record which screens you open and whether you use the simpler version of the briefing. *(added 26 Nov 2026, decision 5)*
- An AI assistant helps in two places: it can rephrase the briefing in simpler words, and it writes a summary of what the group said. A person at NEOVILI reads and approves each AI text before you see it.
- You can stop at any time. You can ask us to delete your answers by writing to [TO FILL: contact address] with your invitation code.
- The results will be published in a form that shows what the group said, without identifying anyone.

**Fields**

- Invitation code (required).
- Checkbox (required): "I have read the information above and I agree to take part."

**Button:** Start

**Note for Milena:** the consent text needs a legal check against the Swiss Federal Act on Data Protection before the pilot.

## 4. Screen 2: Briefing

**Title:** Where your clothes go today

**Text**

1. In Switzerland, about 50,000 tonnes of used clothing and shoes are collected each year. That is about 6 kg per resident. (Source A)
2. People sort the collected items by hand. Up to about two thirds can still be worn. Most of these are sold abroad. (Source A)
3. Items that can no longer be worn become cleaning cloths, recycled fibre, filling or insulation. A small share is disposed of as waste. (Source A)
4. In the European Union, a law adopted in 2025 makes the companies that sell clothes pay for collecting, sorting and recycling them. Each EU country must have its system in place by 17 April 2028. Switzerland is outside the EU and has its own discussion: in March 2026 a motion in the National Council asked for the legal basis for a private sector textile recycling system. (Sources B and C)

**Button under the text:** "Say this in simpler words". The agent returns a simpler version of the same four points. The agent adds no new facts. The simpler version is prepared and approved before the pilot opens, so participants see an approved text at once.

**One question (optional, single choice):** "Before today, how much did you know about what happens to collected clothes?" Options: Nothing / A little / Quite a lot.

**Button:** Continue

## 5. Screen 3: Two possible futures

**Title:** Two possible futures for 2030

**Intro text**

The two descriptions below are illustrations written by NEOVILI to support the discussion. They are possible futures, and other futures are possible too.

**Scenario A: "Sorted here"**

In 2030, the clothes you give away go to a plant in Switzerland. Machines recognise the material and the colour of each item and sort it in seconds. Items that can be worn are sold second hand. Worn items are turned into new fibre for new textiles. Fewer bales of clothing leave the country. The plant needs energy, investment and a steady supply of clothes to run.

[TO VERIFY before the pilot: a first automated centre of this kind was announced for 2026 in St Margrethen (Source D). If it is operating, add one sentence naming it as a real example.]

**Scenario B: "A passport on every garment"**

In 2030, every new garment carries a small digital label. The label tells the sorting machine what the garment is made of, which makes recycling more precise. With your phone, you can read the same label: where the garment was made, what it contains, and how to repair or return it. The label holds data about the product. It holds no data about you, unless a shop or an app links the two.

**After each scenario (single choice):** "How do you feel about this future?" Options: Positive / Mixed / Negative / Unsure.

**Button:** Continue

## 6. Screen 4: Your questions

**Title:** Your view

**Text:** Short answers are welcome. One or two sentences per question are enough. You may skip any question.

**About Scenario A, "Sorted here"**

- A1. What would make you trust a system where machines sort and recycle your clothes in Switzerland?
- A2. What worries you about it?
- A3. Who should pay for it? (Multiple choice, then optional text.) Options: The companies that sell clothes / Municipalities, through taxes or waste fees / Buyers, through a small amount added to the price / A mix / Unsure. Text field: "Why?"

**About Scenario B, "A passport on every garment"**

- B1. What would you want this label to tell you?
- B2. What worries you about it?
- B3. Who should be able to read the information on the label? (Multiple choice, then optional text.) Options: Everyone / Buyers and recyclers / Recyclers and authorities / Unsure. Text field: "Why?"

**Closing question**

- C1. If you could change one rule about how clothes are made, sold, collected or recycled, which rule would it be?

**Button:** Send my answers

**Note for the analysis:** C1 and the "Why?" fields are the inputs coded against the leverage points in the SRL schema v0.1. This coding is done after the pilot by NEOVILI and is invisible to participants.

## 7. Screen 5: Summary

**Title:** What the group said

**Behaviour**

The agent writes one summary of all answers received so far, at fixed moments chosen by the facilitator (for example after 15, 30 and 50 participants). The facilitator approves the summary before it appears. Until a first summary is approved, the screen shows: "Thank you. The group summary will appear here once enough people have answered. Come back with your invitation code from [TO FILL: date]."

**Instructions to the agent for the summary**

- Report what participants said, grouped by question.
- State where views converge and where they differ.
- Report minority views in their own paragraph, with the same care as majority views.
- Use plain words. Add no facts, no advice and no opinion.
- Give counts for the choice questions.

**Participant response to the summary (single choice):** "Does this summary reflect your view?" Options: Yes / Partly / No. Optional text field: "What is missing?"

**Closing text:** Thank you. Your answers help show under which conditions people support new ways of handling used clothes. The results will be published at [TO FILL: address].

## 8. What the pilot measures

- Share of participants who complete all five screens.
- Share who use "Say this in simpler words".
- Share who answer "Yes", "Partly" or "No" to "Does this summary reflect your view?".
- Number of minority views reported in the summary and confirmed by at least one participant.
- Number of agent texts approved, edited or rejected by the facilitator.

## 9. Sources for the briefing

- Source A: Federal Office for the Environment (FOEN), "Clothing and shoes", https://www.bafu.admin.ch/en/clothing-and-shoes. The page was published on 5 July 2019; a more recent federal figure should replace it if one exists. Other sources give between 36,000 and 60,000 tonnes depending on what they count.
- Source B: Directive (EU) 2025/1892 amending Directive 2008/98/EC on waste; European Parliament summary of the adopted text, https://oeil.europarl.europa.eu/oeil/en/procedure-document-summary/pdf?id=1845495
- Source C: Swiss Textiles, "Motion to pave the way for a circular economy in the textile sector", 23 March 2026, https://swisstextiles.ch/en/issues/motion-to-pave-the-way-for-a-circular-economy-in-the-textile-sector. This is an industry association release; the motion text on the parliament website should be cited in the final version.
- Source D: Innovation in Textiles, "Automated recycling plan for Switzerland", https://innovationintextiles.com/sustainable/automated-recycling-plan-for-switzerland/. Trade press; current status of the plant to verify.
- Theme alignment: TRUSTex (Horizon Europe, grant agreement 101181901), https://cordis.europa.eu/project/id/101181901. The pilot shares the theme. Use of the TRUSTex name in the pilot requires the coordinator's agreement.

## 10. Open items

1. Language of the pilot and the pilot community. [TO FILL]
2. Hosting provider, retention date, contact address. [TO FILL]
3. Legal check of the consent text.
4. Status of the St Margrethen plant. [TO VERIFY]
5. TRUSTex results to bring into the scenarios, once Milena supplies the deliverables.
6. SRL schema v0.1: which leverage points are coded from C1 and the "Why?" fields.

## 11. Decisions (Milena, 26 November 2026)

1. **A3 and B3:** one option only. "A mix" covers the combinations.
2. **Final answers:** answers are final once the participant clicks "Send my answers". Before that, "Back" lets them change anything.
3. **Returning with the code:** one code stays valid for the whole pilot. After sending, the same code opens screen 5 to read the summary and to answer "Does this summary reflect your view?" once.
4. **Simpler briefing:** the developer drafts the simpler version (same four points, no new facts, short sentences) and NEOVILI approves it. It is stored the same way an agent text will be stored, with the author marked as human and the approval recorded, so the agent can replace it later with no change to the structure.
5. **Clicks on "Say this in simpler words":** each click is recorded with the code and the time. The consent text on screen 1 gets the sentence: "We record which screens you open and whether you use the simpler version of the briefing."
6. **Hosting:** for the three testers, the Decidim server with test data is fine. The pilot needs a Swiss provider; the developer proposes one (monthly cost, data-centre location, backups) and Milena decides.
7. **Invitation codes:** 60 codes, random and hard to guess, without characters that are easy to confuse (0 and O, 1 and l). Tester codes are marked so their answers stay out of the results. Codes are handed out without recording who receives which one, so nothing in the database or outside it links a code to a person.

**Built in from the start, to prepare the agent:**

- Participants see a text only when its record is marked as approved. This applies to every text an agent will write later.
- Each log record has a status (pending, approved, edited, rejected), the approver and the time, in addition to the fields in section 2.
- An export of the answers and of the log (CSV or JSON) for analysis outside the app.

