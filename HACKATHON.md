# ZaraHack 2026- Project Submission (HACKATHON.md)

> **This is the TEMPLATE.** Copy it into the root of your team's repo as `HACKATHON.md`,
> fill it in, and commit it before the **code freeze on Sunday at 15:00**.

Welcome, and nice work getting this far!

This file is your project's "story card."

**Two different readers will look at this file:**
1. The **human jury**, who score your project.
2. An **automated AI reviewer**, who reads this file *and* opens your actual code to check that what you wrote matches what you built.

Tips before you start:
- This should take about **5–10 minutes** to fill in. Don't overthink it.
- Replace every `> _Your answer..._` block and every `<!-- ... -->` comment with your real answer.
- Write like you're explaining your project to a friend. Short and clear wins.
- The little **"(helps your score on: ...)"** notes tell you which jury rubric category each question feeds, so you know why it matters.

---

## 1. Team

*Who are you, and where does everything live?*
**(helps your score on: Team Work)**

- **Team name:** 2KID
- **Members (name — what each person did):** (Kaloyan - Developer; Kiril - Sales; Ivailo - Deep Research; Daniel - Design & Presentation)
- **How did you split the tasks? Who did what?:**:
  - Kaloyan created the whole demo architecture (Frontend, Backend) as well as ML training
  - Kiril analyzed the problems and structured the pitch strategy
  - Ivailo made sure that we are not inventing the warm water
  - Daniel created the design rules, the logo and the presentation

> _Fill in the fields above. If a link isn't ready yet, write "coming soon" but try to have them all by code freeze._

---

## 2. What Problem Are You Solving?

*What's the problem, and who actually has it?*
**(helps your score on: Idea & Data Integrity)**

> _Your answer — 2–4 sentences. Tell us the problem AND who feels it (students? drivers? your town? business). Real people make it real._

<!-- Example: "Bus riders in our city never know which lines are reliably late. Daily commuters waste time guessing. Our project surfaces the worst-delayed routes from open transit data." -->

---

## 3. How Do You Solve It? (in plain language)

*Explain it to a normal person (grandpa style) — no tech words allowed.*
**(helps your score on: Presentation)**

> _Your answer — 2–4 sentences. Imagine telling a grandparent. What does someone DO with your project, and what do they get out of it?_

---

## 4. What Technologies Do You Use?

- Language(s): TypeScript, Python
- Frontend: NextJS
- Backend: Python with FastAPI
- Data tools / libraries: PyTorch, SKLearn, Pandas, NumPy
- APIs / services: NeonDB, Device native APIs (mocked in the demo)
- Hosting / deployment: Frontend -> Vercel, Backend -> VPS

---

## 5. How Do You Wire Them Together?

*The architecture — how do the pieces talk to each other?*

Multiple public datasets -> Python ML training script -> Generate separate .pkl files -> FastAPI connected to NeonDB serverless database -> Frontend (NextJS / Mobile application) consuming and presenting the data 

---

## 6. Do You Train an ML Model?

Yes

- **What does the model predict or do?**: There are 4 models for stress, mental health and burnout risk classifying as well as one exam score regressor, 
- **What base model / starting point do you use?** LinearRegression, XGBClassifier, GradientBoostingClassifier, RandomForestClassifier, RandomForestRegressor
- **How do you train it?** Datasets provided by Kaggle. Each dataset has different features:
  - Stress Classifier: 'Sleep_Hours', 'Study_Hours', 'Social_Media_Hours', 'Exam_Pressure', 'Student_Type_enc', 'Month'
  - Mental Health Classifier: 'sleep_hours', 'sleep_quality', 'social_media_hours', 'academic_work_pressure', 'physical_activity_days', 'stress_level', 'mood_score'
  - Burnout Risk Classifier: 'Weekly_GenAI_Hours', 'Traditional_Study_Hours', 'Major_enc', 'Year_enc', 'Anxiety_Level_During_Exams', 'Perceived_AI_Dependency', 'UseCase_enc'
  - Exam Score Regressor: 'Hours_Studied', 'Attendance', 'Sleep_Hours', 'Physical_Activity', 'Gender_enc'
  
- **How do you check the prediction is actually accurate?**
  - 1. Train/test split (80/20) — the model never sees the test set during training. All four models use stratify=y to ensure the class distribution is preserved in both splits.
  - 2. 5-fold cross-validation — for each classifier, we also run cross_val_score with StratifiedKFold(n_splits=5) to verify the test accuracy isn't just a lucky split. The CV score and test score should be close — if they diverge, the model is overfitting.

---

## 7. What Datasets Do You Use, and How?

*Real, public data is the heart of this hackathon — show yours off.*
**(helps your score on: Idea & Data Integrity)**

 ---------------------------------------------------------------------------

Dataset 1 — Student Lifestyle & Stress Prediction

- Source: kaggle.com/datasets/sridevilavanyacse/student-lifestyle-and-stress-prediction-dataset (https://www.kaggle.com/datasets/sridevilavanyacse/student-lifestyle-and-stress-prediction-dataset)
- Why: This is the backbone of our daily check-in model. It has exactly the features a phone can infer automatically — sleep, screen time, study hours, exam pressure, month — and a binary stress label. At 25,500 rows it's large enough for a reliable classifier.
- What we did: Dropped ~5% rows with missing Stress_Level (the label). Clipped Study_Hours to ≥0 (21 rows had negative values — data entry errors) and Attendance to 0–100 (112 out-of-range rows). Median-imputed the ~5% missing values across all feature columns. Label-encoded Student_Type. Dropped Attendance and Family_Support as they aren't available at inference time.

  ---------------------------------------------------------------------------

Dataset 2 — AI Impact on Students

- Source: kaggle.com/datasets/laveshjadon/ai-impact-on-students (https://www.kaggle.com/datasets/laveshjadon/ai-impact-on-students)
- Why: Uniquely captures GenAI usage behaviour — hours per week, what students use it for, how dependent they feel. This is the dataset that lets us answer the question "is your AI usage hurting you?", which is the most timely and original angle in the product.
- What we did: Dropped the Student_ID column (row identifier, not a feature). No missing values. Label-encoded Major_Category, Year_of_Study, Primary_Use_Case. Dropped features unavailable at inference (Prompt_Engineering_Skill, Tool_Diversity, Pre_Semester_GPA, Institutional_Policy, Skill_Retention_Score). Added Perceived_AI_Dependency and Primary_Use_Case as two onboarding quiz questions so they are available without daily re-asking.

  ---------------------------------------------------------------------------

Dataset 3 — Student Performance Factors

- Source: kaggle.com/datasets/lainguyn123/student-performance-factors (https://www.kaggle.com/datasets/lainguyn123/student-performance-factors)
- Why: The only dataset with a direct academic outcome (exam score 55–101). Lets us predict whether a student is heading for an at-risk score before the exam happens — the core of the "performance forecast" feature.
- What we did: Imputed ~1–1.4% missing values in Teacher_Quality, Parental_Education_Level, Distance_from_Home using mode. Label-encoded Gender. Dropped all features not available at inference time (Previous_Scores, Tutoring_Sessions, Motivation_Level, Parental_Involvement, Access_to_Resources, Peer_Influence, Teacher_Quality, Family_Income, School_Type, Internet_Access, Learning_Disabilities). Kept only: Hours_Studied, Attendance, Sleep_Hours, Physical_Activity, Gender.

  ---------------------------------------------------------------------------

Dataset 4 — Mental Health Prediction

- Source: kaggle.com/datasets/harpartapsingh13/mental-health-prediction-dataset (https://www.kaggle.com/datasets/harpartapsingh13/mental-health-prediction-dataset)
- Why: The only dataset with clinical-style condition labels (Normal / Anxiety / Burnout / Depression) and a matched treatment recommendation for each. Gives the app a human, actionable output beyond just a number.
- What we did: Dropped rows with any missing feature values (dataset was largely clean). Dropped features unavailable at inference: work_life_balance, concentration_level, social_support. Used stress_level as the output of Model 1 piped in as input — this chains the two models and avoids collecting a self-reported stress number separately. Mapped the 5-point mood input (1–5 from check-in) to the 1–10 scale used in this dataset (×2). Label-encoded the target. Note: dataset is synthetically balanced (125 rows per class exactly) — we used 5-fold CV as the primary accuracy metric rather than a single train/test split.

---

## 8. How Will the Platform Scale?

*Imagine 10,000 people show up tomorrow — what happens?*
**(helps your score on: Adaptive Sustainability)**

> _Your answer — 2–4 sentences. What would hold up? What would break first, and what's your idea to fix it? It's fine to say "we'd need to do X next."_

---

## 9. What Challenges Did You Face?

*Every project hits walls — tell us about yours and how you climbed over.*
**(helps your score on: Tech Execution)**

> _Your answer — 2–4 sentences. Pick the 1–2 biggest struggles and how you dealt with them. "We got stuck, then tried ___" is a great story._

---

## 10. Did You Check What Already Exists?

*Most teams skip this — so doing it is an easy way to stand out. ⭐*
**(helps your score on: Idea & Data Integrity)**

Even though the topic is popular and there are many applications trying to solve a similar problem, there isn't a single application which combines standard multi-agent workflow which uses separately trained ML models to generate an accurate response for the user.
Examples for similar applications are: 

---

## 11. Where Did You Use AI, and What's Not Yours?

*Be open about your helpers — the rules require disclosing AI and third-party work.*
**(helps your score on: AI Fluency)**

- **AI tools used (and for what):** Everything is done using different AI agents (coding, presentation, script, etc.)
- **Third-party code / templates / tutorials you reused:** One YouTube tutorial about vast.ai
- **Their licences:** No idea

---

## 12. Honesty Box

*The most underrated section. Tell us what's NOT done.*
**(helps your score on: Tech Execution)**

> _Your answer — bullet points are great. What's unfinished? Any known bugs? Anything that *looks* finished in the demo but is actually faked, hardcoded, or held together with tape?_

<!--
- Known gaps:
- Not finished yet & Looks done but isn't:
- :
-->


---

**Before you commit:** Did you replace every `> _Your answer..._` block? Are all your links real? Did you double-check no secrets snuck in? Great — commit this file and good luck!
