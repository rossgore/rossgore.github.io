---
title: "Research"
permalink: /research/research/
author_profile: true
classes: research
---

The unifying theme across my work is the use of novel data sources to improve understanding of the problem at hand. Here are descriptions and publications from some of my projects that highlight my different interests and the themes of my research. A full list is on my [publications page](/publications/) and my [Google Scholar profile](https://scholar.google.com/citations?user=Sp4pikIAAAAJ&hl=en). You can also see my [talks and presentations](/talks/).

<nav class="research-nav" aria-label="Research areas">
  <ul>
    <li><a href="#cybersecurity">Cybersecurity</a><span>Ranking vulnerabilities, modeling threats and detecting attacks</span></li>
    <li><a href="#quantum-computing">Quantum Computing</a><span>Evaluating quantum optimization and speedup in simulations</span></li>
    <li><a href="#medical-research">Medical Research</a><span>Mild TBI, spine surgery, reflex analysis and falls</span></li>
    <li><a href="#public-health">Public Health</a><span>COVID-19 forecasting, obesity, emergency care and heat</span></li>
    <li><a href="#autonomy-testing">Autonomy Testing</a><span>Distributed virtual testing of autonomous systems</span></li>
    <li><a href="#leveraging-data-to-better-understand-humanity">Human Behavior</a><span>Social media, mobile phone data and agent-based models</span></li>
    <li><a href="#simulation-debugging-validation-and-verification">Simulation Debugging</a><span>Finding the causes of unexpected simulation output</span></li>
    <li><a href="#datathon">Datathon</a><span>Hampton Roads hurricane evacuation route resilience</span></li>
  </ul>
</nav>

## Cybersecurity

Security teams have more alerts, vulnerabilities and system designs to review than time allows. My research uses public data, machine learning and language models to help them decide what to address first.

### Ranking Vulnerabilities By Threat

Few vulnerabilities are a focus of real-world attacks. We combined public data sources with adversary criteria from MITRE ATT&CK to rank the vulnerabilities most likely to be exploited. We tested the approach on software associated with six universities and four government facilities. It improved the identification of likely targets by an average of 71.5% to 91.3% over the Common Vulnerability Scoring System and reduced annualized patching costs by 23.3% to 25.5%.

{% include research-papers.html papers="/publication/2024-threat-centric-ranking" %}

### Threat Modeling For Software And AI Agents

Threat modeling is often manual and depends on expert input. Deep-STRIDE uses vision-language models and a reasoning model to find threats directly from system diagrams. ASTRIDE extends this approach to AI agents, which face new attacks such as prompt injection and unsafe tool use.

{% include research-papers.html papers="/publication/2026-astride-a-security-threat-modeling-platform,/publication/2025-deep-stride-automated-security-threat-modeling" %}

### Detecting Attacks On Connected Systems

Advanced persistent threats are stealthy and rare in network data, which makes them hard to detect. We combined a language model with logic-based learning to detect them in Internet of Things networks and to explain each decision. Related work protects wind energy data platforms and detects attacks on wind power plants.

{% include research-papers.html papers="/publication/2026-neurosymbolic-learning-for-advanced-persistent-threat,/publication/2025-bassa-llama-fine-tuned-meta-s,/publication/2025-llm-wind-energy-pbom" %}

[See all cybersecurity papers](/publications/?topic=cybersecurity)
{: .area-link}

## Quantum Computing

My quantum computing work tests where quantum optimization and quantum-inspired algorithms can and cannot accelerate agent-based simulations. Rather than forcing classical models into quantum formulations, we examine problem structure and benchmark against strong classical baselines.

{% include research-papers.html papers="/publication/2026-limits-of-quantum-speedup-boltzmann-abm,/publication/2026-challenges-in-applying-quantum-optimization-to" %}

[See all quantum computing papers](/publications/?topic=quantum)
{: .area-link}

## Medical Research

I work with clinicians and rehabilitation researchers to turn scans, signals, interviews and assessments into information that supports care. I also serve on the Leadership Team of the [ODU HEROES Initiative](https://www.odu.edu/heroes-initiative), which supports research on the health of military personnel, veterans and first responders.

### Mild Traumatic Brain Injury

Mild traumatic brain injury is hard to detect on an MRI because the injury patterns are subtle and readers can disagree. Proof-of-TBI fine-tunes several vision-language models on 4,000 labeled brain MRI scans. A reasoning model then compares their predictions and gives a final assessment.

{% include research-papers.html papers="/publication/2026-proof-of-tbi-fine-tuned-vision" %}

### Patient Sentiment And Spine Surgery

Outcomes of adult spinal deformity surgery are hard to predict from clinical measures alone. We measure the sentiment in patient interviews and compare it with established health scores. In a pilot study of 18 patients, sentiment before surgery was associated with outcomes 12 months later. The language model runs offline, so patient data is not shared externally.

{% include research-papers.html papers="/publication/2026-preoperative-patient-sentiment-is-associated-with,/publication/2025-spinal-lexicon" %}

### Neuromuscular Reflex Analysis

The H-reflex is used in sports science, rehabilitation and neurology, but experts can read the same signal differently. We built a decision support system that reads the waveform images and gives a consistent and explainable assessment of fatigue, injury and recovery.

{% include research-papers.html papers="/publication/2026-standardization-of-neuromuscular-reflex-analysis-role" %}

### Falls Risk In Older Adults

A falls assessment covers strength, balance, walking, thinking and fear of falling. We use machine learning to find groups of older adults with similar risk, to learn which factors predict stable walking and to see which measures overlap.

{% include research-papers.html papers="/publication/2026-hierarchical-clustering-reveals-multilevel-structure-for,/publication/2026-multisystem-predictors-of-dynamic-gait-stability,/publication/2026-understanding-falls-risk-profiles-in-older" %}

[See all health papers](/publications/?topic=health)
{: .area-link}

## Public Health

### COVID-19 Case and Vaccine Forecasting

Developed a model at the city and county level of Virginia that gave a short-term forecast for the total number of COVID-19 cases, COVID-19 vaccines administered and supplied. Available at: [https://vmasc.shinyapps.io/va-county-covid-forecast/](https://vmasc.shinyapps.io/va-county-covid-forecast/).

- Provided a 7-day forecast for the number of COVID-19 cases and a 21-day forecast for the COVID-19 vaccines administered and supplied.
- Case forecast for the city/county estimated the age range of individuals with COVID-19 and what their case outcomes were expected to be.
- Attempted to identify tweets from individuals within the city/county that were reporting having COVID-19.
- Designed to be as transparent as possible: for each forecast or piece of insight it provided, it described the methodology behind how it came to that prediction in a straightforward way.
- Was used by the Virginia Department of Health and the Virginia Department of Emergency Management, and reached over 1,000 unique users from the public across 75 cities and counties within Virginia.

<details class="more" markdown="1">
<summary>Show publications and media coverage</summary>

#### Related Publications

- Lynch, C. J., & Gore, R. (2021). [Short-Range Forecasting of COVID-19 During Early Onset at County, Health District, and State Geographic Levels Using Seven Methods: Comparative Forecasting Study.](https://www.jmir.org/2021/3/e24925/)  _Journal of medical Internet research_, _23_(3), e24925.

- Lynch, C. J., & Gore, R. (2021). [Application of one-, three-, and seven-day forecasts during early onset on the COVID-19 epidemic dataset using moving average, autoregressive, autoregressive moving average, autoregressive integrated moving average, and naïve forecasting methods](https://doi.org/10.1016/j.dib.2021.106759). _Data in Brief_, _35_, 106759.

#### Selected Media Coverage

- April 8, 2021. [ODU Research Helping Virginia Plot COVID-19 Vaccine Strategy](https://web.archive.org/web/20220820102709/https://odu.edu/about/odu-publications/insideodu/2021/04/08/feature1)

- March 28, 2021. [How best to predict where coronavirus strikes? ODU forecasters have spent the past year trying.](https://www.pilotonline.com/news/health/vp-nw-covid-odu-forecast-model-20210328-2ycjrnlnrzdpxivc2gnalorjty-story.html)

- April 23, 2020. [Norfolk 10 News (WAVY.com): ODU creates daily COVID-19 forecast model to predict future cases in your area](https://www.wavy.com/news/health/coronavirus/odu-creates-daily-covid-19-forecast-model-to-predict-future-cases-in-your-area/)

- April 30, 2020. [Medium: With data-driven models, every day of COVID-19 can tell us more about what happens next.](https://medium.com/@ODUVMASC/with-data-driven-models-every-day-of-covid-19-can-tell-us-more-about-what-happens-next-3527a99549de?sk=2f13445bfb119503ef7b1c8aa2662708)

</details>

### You Are What You Tweet

We studied the relationship among the obesity rate of urban areas and expressions of happiness, diet and physical activity on social media. We showed that areas with lower obesity rates: (1) have happier tweets and frequently discuss (2) food, particularly fruits and vegetables, and (3) physical activities of any intensity.

<details class="more" markdown="1">
<summary>Show publications and media coverage</summary>

#### Related Publications

- Gore, R. J., Diallo, S., & Padilla, J. (2015). [You are what you tweet: connecting the geographic variation in america’s obesity rate to Twitter content](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0133505). _PloS one_, _10_(9), e0133505.

#### Selected Media Coverage

- January 14, 2016. [ODU Modeling & Simulation Researcher Looks for Clues in Big Data](https://web.archive.org/web/20221009012141/https://www.odu.edu/news/2016/1/vmasc_big_data)

</details>

### Mobile Data As A Public Health Decision Enabler

We used [anonymized cell-phone data](/research/D4D_problem_statement.pdf) from Senegal provided by the Data For Development challenge and joined with demographic data and the location of hospitals to identify those areas in the country where adding an additional hospital would most reduce the travel time during the critical initial period for patients experiencing a heart attack or stroke. The research won the "Practical Application Prize" in the Data For Development (D4D) challenge sponsored by [The Orange Foundation](https://web.archive.org/web/20221221170852/https://www.fondationorange.com/Orange-Foundation-around-the-world)

<details class="more" markdown="1">
<summary>Show publications</summary>

#### Related Publications

- Mutafungwa, E., Thiessard, F., Diallo, P., Gore, R., Jouhet, V., Karray, C. & Diallo, G. (2015). [Mobile Data as Public Health Decision Enabler: A Case Study of Cardiac and Neurological Emergencies.](/research/D4D_Research_report.pdf) In _Data for Development (D4D) Challenge at Net Mob 2015, Boston, USA, 7-10 April 2015_.

</details>

### Neighborhood Health In Norfolk

We study how the design of a city affects the health of its residents. One project estimates how new bicycle and pedestrian paths could improve health outcomes in a census tract. Another uses an agent-based model to show which Norfolk residents are least protected from extreme heat and direct sunlight.

{% include research-papers.html papers="/publication/2023-demographic-inequity-heat-exposure,/publication/2023-growing-an-explanation-of-health-inequities,/publication/2022-estimating-health-effects-paths" %}

## Autonomy Testing

I lead Distributed Virtual Readiness Testing for Autonomies, a 2026 to 2027 project funded through the National Security Technology Accelerator. It tests autonomous systems across connected labs.

[See funded research](/portfolio/)
{: .area-link}

## Leveraging Data To Better Understand Humanity

A major focus of my research is leveraging data that is an artifact of the way we live to better understand human behavior. Typically, this data takes the form of social media data, anonymized GPS mobility data, and anonymized SMS messages and cell phone records. My aim is to gain novel insight about human behavior by quantifying and analyzing these data sources.

### Modeling Human Behavior With Agent Based Models

People are diverse in their knowledge and abilities but their behavior is far from random. However, despite often making rational decisions, their behavior is also emotional. My research with agent-based models has attempted to capture these attributes, when they matter, to better understand how humans operate and how the institutions around them operate in a variety of domains.

<details class="more" markdown="1">
<summary>Show publications, media coverage and slides</summary>

#### Related Publications

- Gore, R., Lemos, C., Shults, F. L., & Wildman, W. J. (2018). [Forecasting changes in religiosity and existential security with an agent-based model.](http://jasss.soc.surrey.ac.uk/21/1/4.html)  _Journal of Artificial Societies and Social Simulation_, _21_(1).

- Shults, F. L., Gore, R., Wildman, W. J., Lynch, C., Lane, J. E., & Toft, M. (2017). [Mutually escalating religious violence: A generative model.](http://jasss.soc.surrey.ac.uk/21/4/7.html) In _Proceedings of the Social Science Conference_ (pp. 1-12).

- Gore, R., Wozny, P., Dignum, F. P., Shults, F. L., Boshuijzen-van Burken, C., & Royakkers, L. (2019, April). [A value sensitive ABM of the refugee crisis in the Netherlands.](/research/spring-sim-19-paper.pdf) In _2019 Spring Simulation Conference (SpringSim)_ (pp. 1-12). IEEE.

- Boshuijzen-van Burken, C., Gore, R., Dignum, F., Royakkers, L., Wozny, P., & Shults, F. L. (2020). [Agent-based modelling of values: The case of value sensitive design for refugee logistics.](http://jasss.soc.surrey.ac.uk/23/4/6.html)  _JASSS: Journal of Artificial Societies and Social Simulation_, _23_(4).

#### Selected Media Coverage

- November 6, 2018. [Researchers created an artificial society to find the causes of religious conflict](https://qz.com/1451287/researchers-created-an-artificial-society-to-find-the-causes-of-religious-conflict/)

- October 31, 2018. [Researchers Simulated Religious Groups With AI to Try to Understand Religious Violence](https://www.vice.com/en/article/598n3z/researchers-simulated-religious-groups-with-ai-to-try-to-understand-religious-violence)

#### Related Slides

- Gore, R. [A Generative Model of the Mutual Escalation of Anxiety Between Religious Groups](/research/MERV-Slides.pptx). Presentation on August 15, 2018 at The Annual Meeting of the International Association for the Cognitive Science of Religion.

- Gore, R. [A value sensitive ABM of the refugee crisis in the Netherlands.](/research/SpringSim19.pptx) Presentation on May 1, 2019 at the 2019 Spring Simulation Conference.

</details>

### Characterizing The Mobile Phone Use Patterns Of Refugee Hosting Provinces In Turkey

We used an anonymized mobile phone data set to understand the experience of refugees throughout Turkey based on their proximity to refugee-targeted violent incidents and refugee camps. We showed that: (1) there is more negative sentiment expressed towards refugees in those areas close to refugee camps and (2) the mobile phone behavior (i.e. number of calls made and text messages sent) in the wake of a violent incident for refugees and non-refugees is more similar the closer the individuals are to the location of the incident. The research won the "Safety and Security Prize" in the Data For Refugees (D4R) challenge sponsored by Türk Telekom.

<details class="more" markdown="1">
<summary>Show publications</summary>

#### Related Publications

- Frydenlund, E., Şener, M. Y., Gore, R., Boshuijzen-van Burken, C., Bozdag, E., & de Kock, C. (2019). [Characterizing the Mobile Phone Use Patterns of Refugee-Hosting Provinces in Turkey.](/research/turkey-refugee-analysis-paper.pdf) In _Guide to Mobile Data Analytics in Refugee Scenarios_ (pp. 417-431). Springer, Cham.

</details>

### Understanding How Locals And Tourists React Differently To City Attractions

We studied how the time of day and if individuals were locals or tourists can affect the sentiment individuals express towards attractions. We showed that: (1) tourists express more positive sentiment towards attractions than locals and (2) more positive sentiment is expressed about attractions in the morning vs. the afternoon / evening.

<details class="more" markdown="1">
<summary>Show publications</summary>

#### Related Publications

- Padilla, J. J., Kavak, H., Lynch, C. J., Gore, R. J., & Diallo, S. Y. (2018). [Temporal and spatiotemporal investigation of tourist attraction visit sentiment on Twitter](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0198857). _PloS one_, _13_(6), e0198857.

</details>

[See all social simulation papers](/publications/?topic=social)
{: .area-link}

## Simulation Debugging, Validation And Verification

The process of developing, verifying and validating models and simulations should be straightforward. Unfortunately, following conventional development approaches can render a model design that appeared complete and robust into an incomplete, incoherent and invalid simulation during implementation. An alternative approach is for subject matter experts (SMEs) to employ formal methods to describe their models. However, formal methods are rarely used in practice due to their intimidating syntax and semantics rooted in mathematics.

To address this problem I have developed an approach to gaining insight about unexpected outputs, in some cases bugs, centered around the practice of predicate-based statistical debugging used in software engineering. This approach is realized in a standalone tool published on my [GitHub](https://github.com/rossgore/IVandVLevelChecker) and in an [online web application](https://vmasc.shinyapps.io/VandVCalculator/). We have a small but regular user base (~25-50 users) and we are always looking to grow it.

<details class="more" markdown="1">
<summary>Show publications and slides</summary>

#### Related Publications

- Gore, R., Reynolds Jr, P. F., Kamensky, D., Diallo, S., & Padilla, J. (2015). [Statistical debugging for simulations.](/research/tomacs-statistical-debugging.pdf)  _ACM Transactions on Modeling and Computer Simulation (TOMACS)_, _25_(3), 1-26.

- Diallo, S. Y., Gore, R., Lynch, C. J., & Padilla, J. J. (2016). [Formal methods, statistical debugging and exploratory analysis in support of system development: Towards a verification and validation calculator tool.](/research/towards-a-v-and-v-calculator.pdf)  _International Journal of Modeling, Simulation, and Scientific Computing_, _7_(01), 1641001.

- Gore, R. J., Lynch, C. J., & Kavak, H. (2017). [Applying statistical debugging for enhanced trace validation of agent-based models.](/research/Applying_statistical_debugging_for_enhanced_trace_.pdf)  _Simulation_, _93_(4), 273-284.

- Gore, R., Diallo, S., Lynch, C., & Padilla, J. (2017). [Augmenting bottom-up metamodels with predicates.](http://jasss.soc.surrey.ac.uk/20/1/4.html)  _Journal of Artificial Societies and Social Simulation_, _20_(1).

#### Related Slides

- Gore, R., Diallo, S. Y. [Verification & Validation Calculator](/research/v-and-v-calculator-tool-presentation.pptx). Presentation on January 17th 2017 to [The MITRE Corporation](https://www.mitre.org/).

</details>

[See all debugging and validation papers](/publications/?topic=verification)
{: .area-link}

## [Datathon](/datathon/datathon/)

I have participated on a team for the Office of Enterprise Research and Innovation in the 2024 Hampton Roads Datathon. You can view our [2024 Datathon project entry](/hr-datathon-2024/index.html).
