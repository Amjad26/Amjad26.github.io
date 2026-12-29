<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-assets/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="readme-assets/hero-light.svg">
  <img src="readme-assets/hero-dark.svg" alt="Four research areas, contactless sensing, biomedical AI, IoT and cybersecurity, each send data into one machine learning core that labels what it sees" width="100%">
</picture>

<img src="readme-assets/wordmark.svg" alt="MUHAMMAD AMJAD RAZA" width="100%">

**Machine Learning Researcher & Computer Science Lecturer**<br>
Contactless sensing · Biomedical AI · IoT and embedded systems · Cybersecurity

*Machines that sense people without touching them.*

<a href="https://amjad26.github.io/"><img src="readme-assets/btn-labs.svg" alt="Lab Manuals" height="47"></a> <a href="https://amjad26.github.io/#research"><img src="readme-assets/btn-research.svg" alt="Research" height="47"></a> <a href="mailto:ch.amjadraza@gmail.com"><img src="readme-assets/btn-email.svg" alt="Email" height="47"></a> <a href="https://www.linkedin.com/in/amjadraza26"><img src="readme-assets/btn-linkedin.svg" alt="LinkedIn" height="47"></a>

<img src="readme-assets/divider.svg" alt="" width="100%">

</div>

## Featured: Interactive Lab Manuals

<a href="https://amjad26.github.io/"><img src="readme-assets/labs-card.svg" alt="Interactive Lab Manuals: 25 subjects and 420 labs at amjad26.github.io" width="100%"></a>

<div align="center">

<a href="https://amjad26.github.io/labs/"><img src="readme-assets/lab-security.svg" alt="Information Security labs" width="23%"></a> <a href="https://amjad26.github.io/dsa/"><img src="readme-assets/lab-dsa.svg" alt="Data Structures and Algorithms labs" width="23%"></a> <a href="https://amjad26.github.io/cn/"><img src="readme-assets/lab-networks.svg" alt="Computer Networks labs" width="23%"></a> <a href="https://amjad26.github.io/ai/"><img src="readme-assets/lab-ai.svg" alt="Artificial Intelligence labs" width="23%"></a>

</div>

Free lab manuals I built as interactive pages for my students, from programming fundamentals, data structures and databases to networks, data communication, operating systems, assembly, web, mobile and AI. Step through ciphers, trees and packets one move at a time, edit code and see the result, and check every task against a tested solution. Every lab also has a Try it yourself section with interactive tools, a quiz and concept cards. All pages are licensed under CC BY-NC-ND 4.0 (see License below).

<img src="readme-assets/stats.svg" alt="24 journal articles, 7 in Q1 journals, co-authors in 13 countries, 420 interactive labs built" width="100%">

## About

I teach computer science and I am a PhD researcher at Khwaja Fareed University of Engineering and Information Technology. My research is contactless human sensing and healthcare AI: turning signals from ultra-wideband radar, cameras, pressure sensors and microphones into systems that recognise activity, gait, breathing, emotion and disease. I apply the same methods to medical images and industrial cybersecurity, and I collaborate with the Bioengineering Research Centre at London South Bank University and with hospitals in South Punjab.

```python
researcher = {
    "name":    "Muhammad Amjad Raza",
    "teaches": "Computer Science",
    "studies": "PhD Computer Science, KFUEIT (2023 to present)",
    "senses":  ["UWB radar", "cameras", "pressure sensors", "microphones"],
    "builds":  "420 interactive labs across 25 subjects",
}
```

## Research Interests

<table>
<tr>
<td width="33%"><img src="readme-assets/icons/sensing.svg" width="48" alt=""><br><b>Contactless Sensing of People</b><br>Activity, gait, breathing and emotion from radar and video.</td>
<td width="33%"><img src="readme-assets/icons/medical.svg" width="48" alt=""><br><b>Medical AI &amp; Rehabilitation</b><br>Medical images, lower-limb disorders and exercise recognition.</td>
<td width="33%"><img src="readme-assets/icons/security.svg" width="48" alt=""><br><b>Cybersecurity</b><br>Malware detection and threat defence in industrial systems.</td>
</tr>
<tr>
<td><img src="readme-assets/icons/iot.svg" width="48" alt=""><br><b>IoT &amp; Embedded Systems</b><br>Sensors, microcontrollers and connected devices.</td>
<td><img src="readme-assets/icons/signals.svg" width="48" alt=""><br><b>Signals &amp; Forecasting</b><br>Speech, time series and sound-based fault detection.</td>
<td><img src="readme-assets/icons/biomech.svg" width="48" alt=""><br><b>Sports Biomechanics</b><br>Motion prediction for cricket stroke analysis.</td>
</tr>
</table>

## Selected Research & Projects

<table>
<tr>
<td width="50%" valign="top">
<img src="readme-assets/projects/uwb-har.svg" alt="Illustration of a radar beside a seated person, with bars for nine activity classes" width="100%"><br>
<b><a href="https://doi.org/10.3390/s26216714">Human Activity Recognition at Home with UWB Radar</a></b> (first author)<br>
One ultra-wideband radar recognises nine everyday activities of 30 people, including seated ones that differ only in small hand movements.<br>
<b>98.35%</b> accuracy with a three-model deep ensemble<br>
<sub>Sensors, 2026 · Transformer · CNN-LSTM · soft voting</sub>
</td>
<td width="50%" valign="top">
<img src="readme-assets/projects/drowsiness.svg" alt="Illustration of a steering wheel beside a breathing signal that slows from alert to drowsy" width="100%"><br>
<b><a href="https://doi.org/10.3390/s24123754">Driver Drowsiness Detection with UWB Radar</a></b><br>
Radar data from each driver is cut into one-minute images; a CNN extracts spatial features and an ensemble decides whether the driver is drowsy.<br>
<b>99.58%</b> accuracy with an RF-XGB-SVM ensemble after GAN augmentation<br>
<sub>Sensors, 2024 · CNN features · ensemble learning</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="readme-assets/projects/cervical.svg" alt="Illustration of a cell image scanned into a feature vector, then sorted by a classifier" width="100%"><br>
<b><a href="https://doi.org/10.3390/s25092826">Cervical Cancer Image Classification</a></b> (first author)<br>
A pre-trained VGG16 extracts image features and an AutoInt model learns how they interact before the classifiers decide.<br>
Near-perfect accuracy with KNN and LightGBM<br>
<sub>Sensors, 2025 · Medical imaging · research study, not clinically deployed</sub>
</td>
<td width="50%" valign="top">
<img src="readme-assets/projects/iiot-malware.svg" alt="Illustration of three views of a malware sample fused by attention into one family label" width="100%"><br>
<b><a href="https://doi.org/10.32604/cmc.2026.077084">HMF-Net: Industrial IoT Malware Detection</a></b><br>
Fuses three views of each sample, its behaviour tags, detection pattern and binary structure, with attention.<br>
<b>92.47%</b> accuracy on 2,515 samples from six families<br>
<sub>CMC, 2026 · Attention fusion · cybersecurity</sub>
</td>
</tr>
</table>

<sub>Figures above are original illustrations, not data or images from the studies.</sub>

## Selected Publications

*24 journal articles, 21 of them in Q1 or Q2 journals. The full list, with a diagram of each method, is on [amjad26.github.io](https://amjad26.github.io/#papers).*

- **Human Activity Recognition in Domestic Settings: An Ultra-Wideband Radar and Deep Learning Ensemble Approach**, Raza, M. A. et al., *Sensors*, 2026. [doi](https://doi.org/10.3390/s26216714)
- **Human Activity Recognition in Domestic Settings Based on Optical Techniques and Ensemble Models**, Raza, M. A. et al., *Sensors*, 2026. [doi](https://doi.org/10.3390/s26051516)
- **Advanced Feature Extraction for Cervical Cancer Image Classification: Integrating Neural Feature Extraction and AutoInt Models**, Raza, M. A. et al., *Sensors*, 2025. [doi](https://doi.org/10.3390/s25092826)
- **Forecast-Origin Phase Support in Periodic Time-Series Learning: Evaluation Bias across Linear, Tree, and Neural Forecasters**, Saleem, A. A., Raza, M. A. et al., *Forecasting*, 2026 (Q1). [doi](https://doi.org/10.3390/forecast8060124)
- **Footwear-Integrated Force Sensing Resistor Sensors: A Machine Learning Approach for Categorizing Lower Limb Disorders**, Siddiqui, H. U. R. et al., *Engineering Applications of Artificial Intelligence*, 2024 (Q1). [doi](https://doi.org/10.1016/j.engappai.2023.107205)
- **Advancing Cricket Biomechanics: Neural Network Based Motion Prediction for Stroke Analysis**, Siddiqui, H. U. R., Raza, M. A. et al., *Array*, 2025 (Q1). [doi](https://doi.org/10.1016/j.array.2025.100644) · [code](https://github.com/Amjad26/Advancing-Cricket-Biomechanics-Neural-Network-Based-Motion-Prediction-for-Stroke-Analysis)
- **IoT Based Railway Track Faults Detection and Localization Using Acoustic Analysis**, Siddiqui, H. U. R. et al., *IEEE Access*, 2022. [doi](https://doi.org/10.1109/ACCESS.2022.3210326)

## Toolkit

<img src="readme-assets/toolkit.svg" alt="Research: Python, deep learning, ensemble models, Transformers, CNN-LSTM, XGBoost, GAN augmentation, PoseNet. Signals and hardware: UWB radar, signal processing, force-sensing resistors, Arduino, ESP32, Raspberry Pi. Teaching stack: C++, Java, SQL Server, Oracle, MongoDB, Linux and Bash, Packet Tracer, 8086 assembly, React, Flutter." width="100%">

## Experience

| When | Role |
| :-- | :-- |
| Aug 2025 to present | **Lecturer**, The University of Lahore |
| Sep 2024 to Aug 2025 | **Lecturer**, Riphah International University, Sahiwal Campus |
| Mar 2021 to Jun 2023 | **Teaching Assistant and Visiting Lecturer**, Khwaja Fareed University of Engineering and Information Technology |

## Honours & Training

<table>
<tr>
<td width="64"><img src="readme-assets/medal.svg" width="56" alt=""></td>
<td><b>Certificate of Merit, Machine Learning</b>, CORVIT, Pakistan, 2021<br><b>USAID Millennium Award, Entrepreneurship Program</b>, USAID and The Islamia University of Bahawalpur, 2015</td>
</tr>
<tr>
<td><img src="readme-assets/certificate.svg" width="56" alt=""></td>
<td><b>Faculty Development Program on Outcome-Based Education</b>, 2026<br><b>Image and Signal Processing of Real-time Biomedical Data</b>, international workshop, Universiti Tun Hussein Onn Malaysia, 2022</td>
</tr>
</table>

## All Lab Manuals

<details>
<summary><b>Every subject and lab, with links</b></summary>

### Information Security Labs

`/labs/`: https://amjad26.github.io/labs/

Fourteen labs, each with a step-by-step walkthrough, in-browser tools, and the aim, theory, procedure, Python solution and viva questions from the lab manual:

1. Python Crash Course
2. Caesar and Polyalphabetic Ciphers
3. Playfair Cipher
4. Vigenère and Rail Fence Ciphers
5. DES Encryption
6. DES Decryption
7. Diffie–Hellman Key Exchange
8. RSA Key Generation, Encryption and Decryption
9. Wireshark: Getting Started
10. Wireshark: HTTP
11. Configuring a Firewall
12. Image Encryption
13. LSB Steganography
14. Audio Encryption

### Object Oriented Programming Labs

Object Oriented Programming Labs (oop/): fourteen C++ labs from functions and classes to inheritance, polymorphism, templates, exceptions, file handling, the STL and object serialization. Every task has a complete program compiled with g++ and its real output; many have a line-by-line replay, and most labs open with a step-by-step walkthrough.

Live: https://amjad26.github.io/oop/

### Systems and Network Administration Labs

`/sna/`: https://amjad26.github.io/sna/

Sixteen Red Hat Enterprise Linux 6 labs, each with an animated walkthrough, the Red Hat commands and configuration files, and the network services set up on a test server with its real output:

1. Installation of Red Hat Linux
2. Software Selection and Installation
3. Basic Commands
4. Introduction to grub.conf
5. Setting up a Samba Server
6. Configuring a DHCP Server and Client
7. Configuring a DNS Server
8. Setting up an NFS File Server
9. Configuring a Proxy Server (Squid)
10. Configuring a Mail Server
11. Configuring an FTP Server
12. Programming in C with gcc
13. Programming in C++ with g++
14. Configuring the Apache Web Server
15. Linux System Administration
16. Using the javac Compiler

### Computer Networks Labs

`/cn/`: https://amjad26.github.io/cn/

14 Cisco Packet Tracer labs (CS-09463). Each page has the lab's network in an editor that runs in the browser (assets/js/netlab.js): devices, cables, IP settings, a Cisco-style command line and animated packets. Solutions show transcripts made by that simulator:

- Lab 1: IPv4 Classes and Network Troubleshooting Commands
- Lab 2: Network Devices, Packet Tracer and Cabling
- Lab 3: LAN Topologies, Router CLI Modes and DNS
- Lab 4: DHCP and DNS on a Server and a Router
- Lab 5: Intra-VLAN Communication
- Lab 6: Inter-VLAN Routing (Router on a Stick)
- Lab 7: Spanning Tree Protocol (STP)
- Lab 8: Rapid Spanning Tree Protocol (RSTP)
- Lab 10: Static Routing, RIP v1 and RIP v2
- Lab 11: OSPF and EIGRP
- Lab 12: IOS Backup and Disaster Recovery
- Lab 13: Frame Relay
- Lab 14: Access Control Lists (ACLs)
- Lab 15: Static and Dynamic NAT (PAT)

### Data Communication Labs

Data Communication & Computer Networks (dccn/, COSC-3203): 15 Cisco labs, from subnetting and VLSM and a first router configuration through VLANs, static routes, RIP, EIGRP and OSPF, DHCP, frame relay, NAT and access lists, to Wireshark, IPv6 addresses and ping and traceroute. Each lab's network is drawn and editable in the page: type the IOS commands from the manual, watch pings and routing updates play step by step, and check every task against its solution.

Live: https://amjad26.github.io/dccn/

### Web Engineering Labs

`/we/`: https://amjad26.github.io/we/

16 labs (CS02407): HTML, CSS, JavaScript, React, Firebase, Node.js and Express. Code tasks use a code lab widget (assets/js/codelab.js, assets/css/codelab.css) with tabs, an editor and a sandboxed live preview; React tasks run with assets/vendor/we-react.js (React 18, React Router 6, Sucrase and a pretend Firebase). Node.js tasks show real terminal runs:

- Lab 1: HTML Fundamentals and Semantic Web Pages
- Lab 2: CSS Fundamentals: Selectors, Box Model, Display and Positioning
- Lab 3: Flexbox, CSS Grid and Responsive Web Design
- Lab 4: JavaScript Fundamentals: Variables, Control Flow, Functions, Strings, Arrays and Objects
- Lab 5: DOM Manipulation, Event Handling, Form Validation and Asynchronous JavaScript
- Lab 6: Introduction to React: Setup, JSX and Components
- Lab 7: React Props, Component Communication and Reusable Components
- Lab 8: React State, Event Handling, Conditional Rendering, Lists and Forms
- Lab 9: React Hooks: useEffect, Timers and Fetching Data from APIs
- Lab 10: Multi-Page React Applications with React Router
- Lab 11: Global State with the React Context API
- Lab 12: Firebase Project Configuration and User Authentication
- Lab 13: Cloud Firestore CRUD, Queries, Storage and Security Rules
- Lab 14: Introduction to Node.js: Runtime, Modules, npm and Asynchronous I/O
- Lab 15: Building HTTP Servers and Connecting Web Clients with Node.js
- Lab 16: REST APIs with Express.js and Full-Stack Integration

### Artificial Intelligence Labs

Artificial Intelligence (CSC-13213): 24 labs. The 16 manual labs cover Python, NumPy and Pandas, agents and uninformed search, heuristic search and the 8-puzzle, minimax with alpha-beta pruning, genetic algorithms, linear and logistic regression, decision trees and KNN, hierarchical clustering, ANN and RNN, NLP and Transformers, computer vision and prompting, vision-language models and tool calling, Ollama applications and RAG. Eight extra interactive labs (17 to 24) step through a neural network, a CNN, an RNN, LSTM and GRU cells, an n-gram language model, a Transformer block, and RAG with a multi-agent assistant, with every number shown and NumPy code that runs in the page. Each task has a tested solution; Python runs in the page through Pyodide.

Live: https://amjad26.github.io/ai/

### Machine Learning Labs

Machine Learning (ml/): 11 labs. They start with NumPy, SciPy, pandas and Matplotlib, then clean and explore datasets and build a decision tree with ID3, a random forest, simple linear and logistic regression, KNN, an SVM and k-means. The Python runs in the page through Pyodide, and each lab has tools to try the idea step by step.

Live: https://amjad26.github.io/ml/

### Deep Learning Labs

Deep Learning (dl/): 16 Keras labs, from a perceptron and backpropagation to dense networks on MNIST, CNNs with padding, batch normalization, dropout and data augmentation, LeNet-5, VGG16 and VGG19 transfer learning, RNN and bidirectional LSTM text models, a GAN and a denoising autoencoder. The outputs come from real runs, and the pages have tools for activations, layer shapes and parameter counts.

Live: https://amjad26.github.io/dl/

### Internet of Things Labs

Internet of Things (iot/): 24 labs, 15 on Arduino and 9 on Raspberry Pi. They cover LEDs and buttons, RGB colours, analog sensors, temperature and humidity with an LCD, servo, DC and stepper motors, a relay, motion and distance sensors, a traffic light, a flow meter and Bluetooth home automation, with wiring, code and calculators to try.

Live: https://amjad26.github.io/iot/

### Compiler Construction Labs

Compiler Construction (cc/): 16 labs. They turn an NFA into a DFA, write a scanner for C in LEX and look inside a flex scanner, build LL(1), LR(0), SLR, canonical LR and LALR parsing tables, compute FIRST and FOLLOW sets, write a recursive descent parser, a yacc calculator and an ANTLR calculator, unify terms, generate three address code as quadruples, triples and indirect triples, generate register code, and optimise it. Every program was compiled and run for its output, and each lab has step by step tools for automata, scanners, parse tables and code. Each lab also has an animated dry run of its program on the lab's input (78 dry runs, played step by step from the programs' real runs) and three practice tasks with solutions.

Live: https://amjad26.github.io/cc/

### Computer Graphics and Multimedia Labs

Computer Graphics and Multimedia (cg/): 12 labs. They draw lines with DDA and Bresenham and circles and ellipses with the midpoint method, apply 2D and 3D transformations, clip lines and polygons, map a window to a viewport, project 3D objects and convert between RGB, HSV and CMY, with the pictures each C++ program draws. The multimedia labs cover motion and shape tweening, guide layers, masks, onion skin and image editing tools, all running in the browser.

Live: https://amjad26.github.io/cg/

### Data Science Labs

Data Science (ds/): 21 labs that follow a data scientist roadmap. They cover statistics, probability, hypothesis tests and linear algebra with calculus; Python with NumPy and Pandas; SQL from basics and joins to window functions, indexing and query plans; data cleaning and merging; charts with Matplotlib, Seaborn, Plotly and Bokeh and dashboard design; machine learning with regression, trees, k means, hierarchical clustering, evaluation, ROC curves and cross validation, plus deep learning frameworks and multi GPU training; and problem solving, storytelling and teamwork. Every program was run for its output, 44 original animated diagrams and 37 line by line dry runs explain the ideas, and Python and SQL run in the browser. Tableau, Power BI and Looker are taught through the same ideas with tools that run in the page.

Live: https://amjad26.github.io/ds/

### Advanced Database Labs

Advanced Database Management Systems (adbms/): 16 MongoDB labs from the CS6409 lab manual with tested solutions. Most mongosh commands can be run in a small MongoDB shell in the page; server-only features (replica sets, sharding, the profiler, backups) are shown as code with an honest description.

Live: https://amjad26.github.io/adbms/

### Mobile Application Development Labs

Mobile Application Development (mad/): 15 Flutter and Dart labs from the CS02310 lab manual (the manual has no Lab 9), with solutions updated for Flutter 3.x, Dart 3 and Material 3. Flutter cannot run on the build machine, so app results are described as "What you should see" with phone sketches; plain Dart programs have a DartPad button, Lab 13's SQL runs in the browser, and the Java, Python and keytool outputs are from real runs.

Live: https://amjad26.github.io/mad/

### Human Computer Interaction Labs

Human Computer Interaction (hci/): 12 labs built from the HCI lab manual. Usability metrics with in-page calculators (completion rate, time-based and relative efficiency, SUS scoring), Nielsen's ten heuristics as live bad and good interfaces, appliance redesign, step counting and person identification from phone sensors (Python runs on simulated data), and user-centred design for five user groups, with every viva question answered.

Live: https://amjad26.github.io/hci/

### Digital Logic Design Labs

Digital Logic Design (dld/): 15 lab pages for the EE7205 lab manual, from the trainer and basic gates through code converters, K-maps, adders, decoders, multiplexers, latches and flip-flops. Each circuit has a schematic with 74xx pin numbers, a truth table computed and checked by script, and a live logic model (assets/js/logiclab.js).

Live: https://amjad26.github.io/dld/

### Applications of ICT Labs

Applications of Information and Communication Technologies (CS-09186): 16 labs covering Microsoft Word (formatting, sections, templates, tables, newsletters, equations), Excel (formulas, sorting, conditional formatting, COUNTIF and statistics, charts, Goal Seek, with an in-page mini spreadsheet), PowerPoint (Slide Master, media, triggers), AI chatbots and prompt engineering, introduction to C++, pseudo-code and dry runs, Flowgorithm sequential and selection flowcharts, code generation, variables and data types, if-else and loops, and a capstone. C++ programs were compiled with g++ and run; several have line by line replays.

Live: https://amjad26.github.io/aict/

### Applied Physics Labs

Applied Physics (physics/): 15 lab pages for the PHYS01115 lab manual: series and parallel circuits, Kirchhoff's laws, neon flash lamp, Melde's experiment, PN and Zener diodes, transistor modes, logic gates, the CRO, vernier caliper, screw gauge, ticker tape timer, simple and compound pendulums. Each experiment has a labelled SVG set-up, the theory derived, sample readings in an editable readings table (assets/js/labcalc.js) with computed columns, percentage error and a least squares graph and every viva question answered.

Live: https://amjad26.github.io/physics/

### Assembly Language Labs

Computer Organization and Assembly Language (coal/): 15 lab pages for the EMU8086 lab manual (each page covers two manual sessions), from ASCII, registers and flags through jumps, shifts, addressing modes, procedures, IMUL and IDIV, string instructions, INT 10h and INT 16h. Every program runs in the in-page 8086 simulator (assets/js/walk/x86.js with the x86ext.js extension for segment definitions, string prefixes, INT 10h, INT 16h and INT 21h function 0Ah). The earlier DEBUG, trainer-kit and 8051 labs are kept as earlier pages.

Live: https://amjad26.github.io/coal/

### Database Systems Labs

Database Systems (dbs/): 16 SQL Server labs from the Fall 2026 Database Systems lab manual, from DBMS basics, data types, DDL/DML/DCL and key constraints to SELECT, grouping, aggregates, ER/EER diagrams, joins, the semester project and a MongoDB (NoSQL) lab. Queries were checked in SQLite and run in an in-browser SQL playground; MongoDB commands run in the in-page shell. Pages from the earlier manual (functions, subqueries, views, triggers, procedures, backup and recovery) are kept for practice.

Live: https://amjad26.github.io/dbs/

### Operating Systems Labs

Operating Systems (os/): 10 lab pages for the CS-3534 lab manual (17 lab sessions), from the Linux environment, gcc, gdb and make through fork/exec/wait, links and file I/O system calls, pipes and redirection, signals and POSIX threads, System V semaphores, TCP sockets and a multi-threaded server, to System V message queues. Every C program and command was run on Ubuntu 24.04 and the pages show the real output; earlier labs (installation, CPU scheduling, file allocation, FIFOs, kernel modules) are kept for practice.

Live: https://amjad26.github.io/os/

### Programming Fundamentals Labs

Programming Fundamentals (pf): fifteen C++ labs for first-semester students, from Dev C++ and the first program to arrays, pointers, strings, structures and file handling. Every program was compiled with g++ and run, and the pages show its real output, with line-by-line replays and step-by-step walkthroughs for the main ideas.

Live: https://amjad26.github.io/pf/

The site is plain HTML, CSS and JavaScript with no build step. Python code blocks run in the browser with [Pyodide](https://pyodide.org). Fonts (Atkinson Hyperlegible, Space Grotesk, JetBrains Mono) and Prism are included in `assets/`.

</details>

## License

<a href="https://creativecommons.org/licenses/by-nc-nd/4.0/"><img src="readme-assets/cc-by-nc-nd.svg" alt="CC BY-NC-ND 4.0" height="31"></a>

© 2026 Muhammad Amjad Raza. All lab pages, text, pictures, simulators and code on [amjad26.github.io](https://amjad26.github.io/) and in this repository are licensed under the [Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International License](https://creativecommons.org/licenses/by-nc-nd/4.0/). You may share them with credit, for non-commercial purposes only, and without changes. Downloading, copying or republishing the pages, or using them in paid courses, is not allowed. The full licence text is in [LICENSE](LICENSE). Third-party libraries and fonts in `assets/vendor` and `assets/fonts` keep their own licences.

<div align="center">

<img src="readme-assets/divider.svg" alt="" width="100%">

### Teaching what I build. Building what I research.

Questions about the labs, or about contactless sensing and healthcare AI? Write to me.

<a href="mailto:ch.amjadraza@gmail.com"><img src="readme-assets/btn-email.svg" alt="Email me" height="47"></a> <a href="https://github.com/Amjad26"><img src="readme-assets/btn-github.svg" alt="GitHub" height="47"></a> <a href="https://amjad26.github.io/"><img src="readme-assets/btn-labs.svg" alt="Lab Manuals" height="47"></a>

**SENSE · LEARN · TEACH · BUILD**

</div>
