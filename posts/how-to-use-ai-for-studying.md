---
title: how to use ai for studying
date: 2026-12-21
summary: a practical guide to studying with ai: prompts that make it test you, how to get clean text out of pdfs and slides, and a weekly routine that makes the learning stay.
---
most students use ai the wrong way round. they paste a question, receive an answer, copy it down and feel productive. the research from the last two years says plainly what that does: it raises the grade on the homework and lowers the score on the exam.[^1] the same tools, used differently, have produced some of the largest learning gains ever recorded in a classroom.[^2] this guide is about the second way.

the method rests on one rule. you attempt first, and the ai responds to your attempt. everything below is a way of keeping that rule while you work with real study material, which means your lecture slides, your textbook chapters and your past papers.

## start with your own material, not the open internet

an ai that answers from memory will sometimes sound sure and be wrong. an ai that works from the pdf in front of it can be checked against that pdf. the first habit, then, is to give it your course material and tell it to stay inside it.

upload the lecture slides, the textbook chapter or the past paper. then set the ground rules before you ask anything. a prompt that works well is this one:

> you are my tutor for the attached material. use only what is in the attached files. when you state a fact, tell me the page or slide it came from. if the answer is not in the files, say so plainly and do not guess. never give me a full answer before I have tried. ask me first what I think.

the last two sentences matter most. they turn a machine that hands out answers into one that asks questions, which is the design the harvard physics tutor used when it gave one step at a time and told students to try first.[^3]

## getting the text out of a pdf cleanly

most study problems start here. a pdf is a picture of a page, and a machine reads it well only when the text underneath is clean.

if the pdf was exported from a document, the text is already inside it and any modern assistant can read it once you attach the file. if it is a scan or a phone photo, the pages are only images. run it through optical character recognition first. google drive does this when you open a scanned pdf as a google doc, and free tools such as ocrmypdf add a searchable text layer to the file.

very long files need cutting. a three hundred page textbook will not be handled as well as a thirty page chapter. split it by chapter and work on one chapter per conversation. on a computer with python, a command like pdftotext from the poppler tools turns a pdf into a plain text file, and a text file is the most reliable thing you can give an assistant.

slides need one extra step. a slide is mostly diagrams and fragments, so ask the ai to read the notes and the speaker comments too, and tell it to flag any slide where the meaning depends on a picture it cannot see. then describe that picture to it in your own words, which is itself a good test of whether you understood the slide.

## extract first, then study

before you ask any question, make the ai build a map of the material. this does the sorting that a good student does by hand, and it shows you the shape of what you have to learn. use this prompt:

> read the attached chapter. give me the main ideas as a numbered outline, with a one-line definition for every technical term and the page where it appears. then list the five things in this chapter an examiner is most likely to test, and say why for each one.

then pull out the pieces you will actually revise from. ask for a glossary of every key term. ask for every formula with a plain description of what each symbol means. ask for every worked example, listed with the method it teaches. keep these as your own notes in a document. the ai produced the first draft, and your job is to correct it against the source and rewrite the parts you did not understand.

## make it teach you, one step at a time

when a topic is hard, do not ask for an explanation. ask for a process:

> I am going to explain this topic to you as if you were a first year student. listen to my explanation and tell me exactly where it is wrong, incomplete or vague. do not correct me by rewriting it. point to the weak sentence and ask me a question that makes me find the fault myself.

this is the feynman method with a patient partner. explaining a thing aloud exposes the gaps that reading hides, and it is the same reason the old method of reciting to a teacher worked for centuries.

for a topic you cannot yet explain, use a ladder:

> teach me this topic in stages. begin with the simplest idea underneath it and ask me one question. only move to the next stage when my answer is correct. if I am wrong, give me a hint and not the answer, and let me try again.

## test yourself until it stays

reading the same page twice feels productive and does little. the experiments on memory show that being tested on material beats rereading it after a few days, even though rereading feels easier and more certain.[^4] use ai as the examiner:

> from the attached material, write ten questions that need me to recall and apply what I read, and not just repeat a definition. ask them one at a time. wait for my answer. after each answer, tell me whether it is right, what is missing, and where in the material the full answer lives. at the end, list the topics I got wrong so we can return to them.

for an exam, move to a harder prompt:

> build a practice paper from the attached past papers in the same style, marks and time limit as the real exam. I will answer under time pressure. mark my script strictly using the marking criteria, and tell me what a top answer would have contained.

then spread it out. ask the same questions again after one day, after one week and after one month. the questions you miss go back into the pile and the ones you answer correctly move further away. a study plan is just that schedule, and the ai can draw it up once you tell it the exam date and the hours you have.

## check the answer against the source

an assistant can state something false in the same calm voice it uses for something true. build a checking habit into the work. ask it to quote the exact sentence from the material that supports each claim. open the page and read it. when the quote does not say what the ai said it says, you have caught an error and learned something real.

for anything that matters, such as a medical dose, a legal rule, a formula in an engineering design or a ruling in fiqh, confirm it in the textbook, from your lecturer or from a qualified scholar. the assistant is a study partner and does not replace the source.

## the order matters

a study of students writing essays found that those who thought and wrote on their own first, and only then used ai, kept stronger recall and showed more brain activity than those who began with ai.[^5] copy that order. write your answer to the past paper question before you look at the model answer. summarise the chapter from memory before you ask for its summary. attempt the problem before you ask for a hint. in each case the ai comes second.

## a weekly routine that works

on the first day of a topic, upload the material, ask for the outline and the likely exam questions, and read the source with that map beside you. on the second day, explain each section back to the ai and fix the gaps it finds. on the third day, sit the ten-question quiz and write down what you missed. at the end of the week, take a timed practice paper and mark it with the ai. repeat the missed questions the next week and again the week after.

students who build the habit of reading every day find this much easier, because the material is never new on the night before the exam. that is the reason the nuur reading community exists. each day there is a reading task, you post your check-in before 11:59 pm, and a group of readers notices when you stop. if you want that daily rhythm around your own studying, join here: [selar.com/11p506245t](https://selar.com/11p506245t). if you want the streaks and reminders on telegram, start nuur at [t.me/NuurGrowthBot](https://t.me/NuurGrowthBot).

## the point

ai gives a student a tutor that is awake at any hour, never tired of the same question and able to work from your own notes. used to receive answers, it makes you faster at looking informed. used to test, to question and to expose what you do not know, it makes you better at the subject. you decide which one you are building each time you open the chat.

[^1]: bastani, bastani, sungu, ge, kabakcı and mariman, "generative ai without guardrails can harm learning: evidence from high school mathematics," proceedings of the national academy of sciences 122(26), 2025. https://knowledge.wharton.upenn.edu/article/without-guardrails-generative-ai-can-harm-education
[^2]: de simone, tiberti, barron rodriguez, manolio, mosuro and dikoru, world bank policy research working paper 11125, 2025, on an ai tutoring programme in edo state, nigeria. https://openknowledge.worldbank.org/entities/publication/15e1ff08-15ae-4f7a-b2a8-d146e6c113ee/full
[^3]: kestin, miller, klales, milbourne and ponti, "ai tutoring outperforms in-class active learning," scientific reports 15, 2025. https://pmc.ncbi.nlm.nih.gov/articles/PMC12179260/
[^4]: roediger and karpicke, "test-enhanced learning: taking memory tests improves long-term retention," psychological science 17(3), 2006. https://pubmed.ncbi.nlm.nih.gov/16507066/
[^5]: kosmyna et al., "your brain on chatgpt," mit media lab, 2025. https://www.media.mit.edu/publications/your-brain-on-chatgpt/
