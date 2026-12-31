INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Architecture pattern, also called ports and adapters, that isolates the application core from the outside world (user interface, database, external services). The core talks to the outside only through ports, and adapters implement those ports for each technology, so the core can be tested and driven without them. Introduced by Alistair Cockburn in 2005.', 'Hexagonal architecture', 'Craft, Architecture', ARRAY['ARCHITECTURE', 'CRAFT'], NOW(), 2005)
;

INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Software design approach that models the code on the business domain, built with domain experts through a shared ubiquitous language. Strategic design splits a large system into bounded contexts; tactical patterns include entities, value objects, aggregates, repositories and domain events. Introduced by Eric Evans in his 2003 book Domain-Driven Design: Tackling Complexity in the Heart of Software.', 'Domain-Driven Design (DDD)', 'DDD, Architecture, Design', ARRAY['DDD', 'ARCHITECTURE'], NOW(), 2003)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Software engineer and instructor, Robert C. Martin, introduced the collection of principles in his 2000 paper Design Principles and Design Patterns about software rot. The SOLID acronym was coined around 2004 by Michael Feathers.', 'SOLID', 'Design, OOP', ARRAY['DESIGN'], NOW(), 2000)
;

-- TODO Double emploi avec l'import via script js
INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Automated testing technique that feeds a program large amounts of random, malformed or unexpected inputs to find crashes, assertion failures and security vulnerabilities. Coined by Barton Miller at the University of Wisconsin in 1988, in a class project that sent random input to Unix utilities.', 'Fuzz testing', 'Testing, Security', ARRAY['TEST', 'CRAFT'], NOW(), 1988)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Object-oriented design principle: instead of asking an object for its data and deciding outside of it, tell the object what to do, so that behaviour stays with the data it uses. The phrase comes from Alec Sharp''s Smalltalk by Example (1997) and was popularised by Andy Hunt and Dave Thomas, the Pragmatic Programmers.', 'Tell, Don''t Ask', 'Design, OOP', ARRAY['DESIGN'], NOW(), 1997)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Communication protocol that gives a client and a server a persistent, full-duplex channel over a single TCP connection, so the server can push messages without being polled. The connection starts as an HTTP request upgraded through a handshake, then uses the ws:// or wss:// schemes. Standardised by the IETF as RFC 6455 in 2011.', 'WebSocket', 'Web, Network, Real-time', ARRAY['WEB'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('A distributed data store cannot guarantee Consistency (every read sees the latest write), Availability (every request gets a response) and Partition tolerance all at once: during a network partition it must give up either consistency or availability. Conjectured by Eric Brewer in 2000 and proven by Seth Gilbert and Nancy Lynch in 2002.', 'CAP theorem', 'Distributed systems, Database', ARRAY['DATABASE'], NOW(), 2000)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Distinction made by Fred Brooks in his 1986 essay No Silver Bullet: essential complexity is inherent to the problem the software must solve, while accidental complexity comes from the tools, languages and choices used to solve it. Only accidental complexity can be removed, so no single technique can bring an order-of-magnitude gain in productivity. Ben Moseley and Peter Marks revisited it in Out of the Tar Pit (2006).', 'Accidental vs essential complexity', 'Design, Complexity', ARRAY['DESIGN'], NOW(), 1986)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Team sizing rule from Amazon: a team should be small enough to be fed by two pizzas. Fewer people means fewer communication paths, so the team can decide quickly and own its service end to end with little coordination overhead. The rule is attributed to Jeff Bezos in the early 2000s, when Amazon reorganised into small autonomous teams.', 'Two-pizza team', 'Team, Organisation', ARRAY['AGILE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Organisations that design systems produce designs that copy their own communication structures: the boundaries between modules follow the boundaries between teams. Team organisation is therefore an architecture decision. Stated by Melvin Conway in his 1968 paper How Do Committees Invent? and named Conway''s law by Fred Brooks in The Mythical Man-Month (1975).', 'Conway''s law', 'Architecture, Organisation, Team', ARRAY['ARCHITECTURE'], NOW(), 1968)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Development practice where code is written in short cycles driven by tests: write a failing test (red), write the simplest code that makes it pass (green), then improve the design while keeping the tests green (refactor). Tests become a safety net and a guide for design. Kent Beck developed it as part of Extreme Programming and described it in Test-Driven Development: By Example (2002).', 'Test-Driven Development (TDD)', 'Testing, XP, Design', ARRAY['TEST', 'CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Migration pattern that replaces a legacy system gradually instead of rewriting it in one go: a new system grows around the old one, features are moved over one at a time behind a routing layer, until the legacy system can be switched off. Each step delivers value and keeps the risk small. Named by Martin Fowler in 2004 after the strangler fig, a plant that grows around its host tree until it replaces it.', 'Strangler fig', 'Legacy, Migration, Architecture', ARRAY['ARCHITECTURE'], NOW(), 2004)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Technique that turns a feature on or off at runtime through configuration, without deploying new code. It separates deployment from release: unfinished code can be merged and shipped hidden, then rolled out progressively, tested on a subset of users or switched off in an incident. Each flag adds branching to the code, so it should be removed once no longer needed. Pete Hodgson classifies the kinds of flags in Feature Toggles (aka Feature Flags) (2017).', 'Feature flag', 'Deployment, Release, Continuous Delivery', ARRAY['OPS'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Persistence pattern that stores every change to the application state as an immutable event in an append-only log, instead of overwriting the current state. The current state is rebuilt by replaying the events, which gives a full audit trail and lets you reconstruct the state at any past moment. Described by Martin Fowler in his 2005 article Event Sourcing, and popularised by Greg Young together with CQRS.', 'Event sourcing', 'Architecture, Persistence, CQRS', ARRAY['ARCHITECTURE', 'DDD'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Property of an operation that produces the same result whether it is applied once or several times. It makes retries safe: after a timeout or a lost response, a client can resend the request without creating a duplicate payment or order. In HTTP, RFC 9110 (2022) defines methods such as GET, PUT and DELETE as idempotent, but not POST, which APIs often make safe to retry with an idempotency key.', 'Idempotence', 'HTTP, Distributed systems, Reliability', ARRAY['WEB', 'ARCHITECTURE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Stability pattern that wraps calls to a remote service and stops calling it once failures pass a threshold. While open, calls fail fast instead of waiting for timeouts, which keeps one failing dependency from exhausting threads and cascading through the system. After a delay, a half-open state lets a trial call through to check whether the service has recovered. Popularised by Michael Nygard in Release It! (2007).', 'Circuit breaker', 'Resilience, Distributed systems, Stability', ARRAY['ARCHITECTURE', 'OPS'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Technique that measures how good a test suite is by injecting small faults (mutants) into the code, such as flipping a condition or changing an operator, then running the tests. A mutant that makes a test fail is killed; one that survives reveals behaviour no test checks, which code coverage alone cannot show. Proposed by Richard Lipton in 1971 and published by DeMillo, Lipton and Sayward in Hints on Test Data Selection (1978).', 'Mutation testing', 'Testing, Quality, Test suite', ARRAY['TEST'], NOW(), 1971)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Testing technique for legacy code: run the existing system on a large set of inputs, record its outputs as the reference (the golden master), then check after each change that the outputs are still identical. It builds a safety net for refactoring code that has no tests and whose expected behaviour nobody can fully state. Close to the characterization tests described by Michael Feathers in Working Effectively with Legacy Code (2004).', 'Golden master', 'Testing, Legacy, Refactoring', ARRAY['TEST', 'CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Testing technique where the test produces an output, such as text, JSON or an image, and compares it with a previously approved version stored next to the test. When they differ, a diff shows the change and a person decides whether to approve the new output. It replaces many hand-written assertions on complex results and makes a good safety net for legacy code. Popularised by Llewellyn Falco through the ApprovalTests libraries.', 'Approval testing', 'Testing, Legacy, Refactoring', ARRAY['TEST'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice of separating programmers from the code they write, so that the code belongs to the team and its defects can be discussed openly. Developers ask others to read their code to find errors, and criticism targets the code, never the person. It laid the ground for code reviews and collective code ownership. Described by Gerald Weinberg in The Psychology of Computer Programming (1971).', 'Egoless programming', 'Code review, Team, Collaboration', ARRAY['CRAFT'], NOW(), 1971)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Research programme that measures software delivery performance. Its metrics are change lead time, deployment frequency, change fail rate and failed deployment recovery time (called time to restore service until 2023), plus deployment rework rate since 2024. Its studies show that speed and stability go together instead of trading off. Founded by Nicole Forsgren, Jez Humble and Gene Kim; its findings are summarised in the book Accelerate (2018).', 'DORA (DevOps Research and Assessment)', 'DevOps, Metrics, Continuous Delivery', ARRAY['OPS'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Reusable solutions to recurring design problems, each described by a name, the problem it solves, its solution and its trade-offs. A shared name such as Strategy or Observer lets developers discuss a design in a few words. Catalogued for object-oriented software in Design Patterns (1994) by Erich Gamma, Richard Helm, Ralph Johnson and John Vlissides, the Gang of Four, inspired by the architect Christopher Alexander''s A Pattern Language (1977).', 'Design Patterns', 'Design, OOP, Patterns', ARRAY['DESIGN'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Agile method that pushes good engineering practices to the extreme so that software can change at low cost: pair programming, test-driven development, continuous integration, refactoring, simple design, small releases and close work with the customer. It rests on values such as communication, simplicity, feedback and courage. Created by Kent Beck in the late 1990s and described in Extreme Programming Explained (1999).', 'Extreme Programming (XP)', 'Agile, XP, Practices', ARRAY['AGILE', 'CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice where two developers work on the same code at one workstation: the driver writes the code while the navigator reviews each line and thinks about the overall direction, and they switch roles often. Code is reviewed as it is written, knowledge spreads across the team and fewer defects get through. A core practice of Extreme Programming; Laurie Williams and Robert Kessler studied its effects in Pair Programming Illuminated (2002).', 'Pair programming', 'XP, Collaboration, Code review', ARRAY['CRAFT', 'AGILE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice where the whole team works on the same thing, at the same time, on the same computer. One person, the driver, types while the others navigate and decide what to write, and the driver changes every few minutes. Knowledge is shared continuously, decisions are made together and work no longer waits for reviews or hand-offs. Also called ensemble programming, it was popularised by Woody Zuill and his team at Hunter Industries in the early 2010s.', 'Mob programming', 'Collaboration, Team, XP', ARRAY['CRAFT', 'AGILE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Principle of always leaving the code a little cleaner than you found it: rename an unclear variable, extract a function, remove dead code while working on a change. Many small improvements made continuously stop the code from rotting, without waiting for a big refactoring project. Adapted from the scouts'' rule of leaving the campground cleaner than you found it, and popularised by Robert C. Martin in Clean Code (2008).', 'Boy Scout Rule', 'Refactoring, Clean code, Craft', ARRAY['CRAFT'], NOW(), 2008)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice where every developer merges their work into the shared main branch at least daily, and each merge triggers an automated build and test run. Integration problems show up within minutes, while they are small and easy to fix, instead of piling up before a release. The term was coined by Grady Booch in 1991, made a core practice by Extreme Programming, and described by Martin Fowler in his article Continuous Integration (2000).', 'Continuous integration (CI)', 'CI, Automation, Continuous Delivery', ARRAY['OPS', 'CRAFT'], NOW(), 1991)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Culture and set of practices that bring development and operations together, so that the team building the software also shares responsibility for running it. It relies on automation (continuous integration and delivery, infrastructure as code), monitoring and fast feedback to release often and safely. The term comes from the first DevOpsDays conference, organised by Patrick Debois in Ghent in 2009; its practices are gathered in The DevOps Handbook (2016).', 'DevOps', 'DevOps, Culture, Automation', ARRAY['OPS'], NOW(), 2009)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Branching model where all developers integrate their work into a single shared branch, the trunk, at least once a day, using only very short-lived branches if any. It avoids long-lived feature branches and painful merges, and keeps the trunk always releasable; unfinished work is hidden behind feature flags. The DORA research links it to higher delivery performance. Paul Hammant documents the practice on trunkbaseddevelopment.com.', 'Trunk-based development', 'Git, Branching, Continuous Integration', ARRAY['OPS', 'CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Thinnest possible implementation of a system that performs one small function end to end, through every main architectural layer, and is built, tested and deployed automatically. Built first, it validates the architecture and the delivery pipeline early, then features are added onto it. Term coined by Alistair Cockburn; Steve Freeman and Nat Pryce start projects with one in Growing Object-Oriented Software, Guided by Tests (2009).', 'Walking skeleton', 'Architecture, Agile, Delivery', ARRAY['ARCHITECTURE', 'AGILE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Metaphor for the future cost of code that no longer matches what we know about the problem, often because of shortcuts taken to ship faster. Like financial debt, it can be a useful trade-off, but it charges interest: every change in that code takes longer, until the debt is paid back by refactoring. Coined by Ward Cunningham in his 1992 OOPSLA experience report The WyCash Portfolio Management System.', 'Technical debt', 'Refactoring, Quality, Maintenance', ARRAY['CRAFT'], NOW(), 1992)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Disciplined technique for improving the structure of existing code without changing its behaviour, through a series of small steps such as renaming, extracting a function or moving a method, each checked by the tests. It keeps code easy to change and is how technical debt gets paid back. Formalised by William Opdyke in his 1992 PhD thesis, and popularised by Martin Fowler in Refactoring: Improving the Design of Existing Code (1999).', 'Refactoring', 'Refactoring, Design, Clean code', ARRAY['CRAFT'], NOW(), 1992)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Existing code that a team must keep running but is afraid to change, usually because it is hard to understand and nobody knows exactly what it does. Michael Feathers gives a practical definition in Working Effectively with Legacy Code (2004): legacy code is simply code without tests. To change it safely, you first find seams to break dependencies, put it under characterization tests, then refactor in small steps.', 'Legacy code', 'Legacy, Testing, Refactoring', ARRAY['CRAFT', 'TEST'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Design guideline, also called the principle of least knowledge: a method should only talk to its close collaborators (its own object, its parameters, the objects it creates and its fields) and not reach through them, as in a.getB().getC().doSomething(). It reduces coupling, so a change in one class ripples less through the code. Formulated in 1987 on the Demeter project at Northeastern University, and published by Karl Lieberherr and Ian Holland.', 'Law of Demeter', 'Design, OOP, Coupling', ARRAY['DESIGN'], NOW(), 1987)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Principle of implementing a feature only when it is actually needed, not when you merely foresee needing it. Speculative code costs time to build, delays what is needed now, and adds complexity to carry and maintain, often for a need that never comes. It relies on simple design and refactoring to add the feature later. A principle of Extreme Programming, associated with Ron Jeffries; Martin Fowler details its costs in his article Yagni (2015).', 'YAGNI (You Aren''t Gonna Need It)', 'XP, Simplicity, Design', ARRAY['CRAFT', 'DESIGN'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Methodology of twelve principles for building web applications that are easy to deploy and scale in the cloud, such as storing config in environment variables, treating backing services as attached resources, running stateless processes, keeping dev and prod close and handling logs as event streams. Published in 2011 by Adam Wiggins, co-founder of Heroku, on 12factor.net.', 'The Twelve-Factor App', 'Cloud, Deployment, Configuration', ARRAY['OPS', 'ARCHITECTURE'], NOW(), 2011)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Principle of preferring the simplest solution that works over a clever or general one. Simple code is easier to read, test, debug and change, while every unnecessary layer or abstraction adds a cost that the whole team pays on each change. The phrase is attributed to Kelly Johnson, an aircraft engineer at Lockheed''s Skunk Works, around 1960, and was later adopted as a design principle in software.', 'KISS (Keep It Simple, Stupid)', 'Simplicity, Design, Clean code', ARRAY['DESIGN', 'CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Principle stating that every piece of knowledge must have a single, unambiguous, authoritative representation within a system. It targets duplicated knowledge, such as a business rule written in two places that drift apart, rather than any two similar lines of code, which may well change for different reasons. Formulated by Andy Hunt and Dave Thomas in The Pragmatic Programmer (1999).', 'DRY (Don''t Repeat Yourself)', 'Design, Duplication, Clean code', ARRAY['DESIGN', 'CRAFT'], NOW(), 1999)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Architecture pattern that uses separate models to change data (commands) and to read it (queries), so each side can be designed, stored and scaled for its own needs. It often goes with event sourcing, but adds complexity and is worth it only where reads and writes really differ. Named by Greg Young, it extends the Command-Query Separation principle that Bertrand Meyer described in Object-Oriented Software Construction (1988).', 'CQRS (Command Query Responsibility Segregation)', 'Architecture, DDD, Event sourcing', ARRAY['ARCHITECTURE', 'DDD'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('When a measure becomes a target, it ceases to be a good measure: people optimise the number instead of what it was meant to reflect. In software, a code coverage threshold yields tests without assertions, and a velocity target inflates story points. Metrics stay useful to learn, not to judge. Stated by the economist Charles Goodhart in 1975; the common phrasing comes from the anthropologist Marilyn Strathern in 1997.', 'Goodhart''s law', 'Metrics, Management, Team', ARRAY['AGILE'], NOW(), 1975)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('With a sufficient number of users of an API, it does not matter what you promise in the contract: all observable behaviours of your system will be depended on by somebody. Even an undocumented detail such as response order, timing or an error message can break clients when it changes, so the real contract is wider than the documented one. Observed by Hyrum Wright at Google and discussed in Software Engineering at Google (2020).', 'Hyrum''s law', 'API, Compatibility, Contract', ARRAY['ARCHITECTURE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Robustness principle: be conservative in what you send, be liberal in what you accept. Strict output and tolerant input let systems built by different teams keep working together despite small deviations. Too much tolerance has a cost, though: accepted mistakes become de facto standards that everyone must support. Stated by Jon Postel in the IP and TCP specifications, RFC 760 and RFC 761 (1980); RFC 9413 (2023) discusses its limits.', 'Postel''s law', 'Protocols, Interoperability, API', ARRAY['WEB', 'ARCHITECTURE'], NOW(), 1980)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Minimum number of team members who would have to suddenly leave, as if hit by a truck, before a project stalls because nobody else knows how a critical part works. A truck factor of one reveals a knowledge silo and a risk for the team. It is raised by spreading knowledge: pair and mob programming, code reviews, collective code ownership and up-to-date documentation. Also called the bus factor.', 'Truck factor', 'Team, Knowledge sharing, Risk', ARRAY['AGILE', 'CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Incident review that looks for how the system, tools and processes allowed a failure, instead of who is to blame. Because people are not punished for honest mistakes, they share exactly what they saw and did, which is the only way to learn what really happened and fix the causes. It ends with concrete actions. Popularised by John Allspaw in his 2012 article Blameless PostMortems and a Just Culture, written at Etsy.', 'Blameless postmortem', 'Incident, Culture, Learning', ARRAY['OPS'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice of moving testing, quality and security checks earlier in the development cycle, to the left of a timeline that runs from design to production. A defect found while writing the code costs far less to fix than one found after release, so teams test from the start, automate checks in the pipeline and involve testers and security experts in design. The term comes from Larry Smith''s 2001 article Shift-Left Testing.', 'Shift left', 'Testing, Quality, DevSecOps', ARRAY['TEST', 'OPS'], NOW(), 2001)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Understanding how the underlying hardware works, such as CPU caches, memory access and disks, in order to write software that works with it rather than against it. Data laid out to fit cache lines and read sequentially can run orders of magnitude faster. The phrase comes from the racing driver Jackie Stewart, who said drivers need it with their car; Martin Thompson brought it to software, notably with the LMAX Disruptor.', 'Mechanical sympathy', 'Performance, Hardware, Low latency', ARRAY['SOFTWARE_ENGINEERING'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Technique for making a large change to a codebase without breaking it: write down the goal, try it naively, note in a graph the prerequisites revealed by what breaks, then revert. Repeat for each prerequisite and make the changes from the leaves of the graph up, so the code keeps working and every step can be committed. Suited to big refactorings in legacy code. Described by Ola Ellnestam and Daniel Brolund in The Mikado Method (2014).', 'Mikado method', 'Refactoring, Legacy', ARRAY['CRAFT'], NOW(), 2014)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Access control flaw where an application uses an identifier sent by the client, such as an id in a URL, to fetch an object without checking that the requester may access it: changing /invoices/42 to /invoices/43 shows someone else''s invoice. The fix is an authorization check on every access, on the server; unguessable ids only hide the flaw. OWASP listed it in its Top 10 of 2007 and 2013, then merged it into Broken Access Control in 2017.', 'IDOR (Insecure Direct Object Reference)', 'Security, Access control, API', ARRAY['WEB'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Attack where a malicious site makes the victim''s browser send a request to another site where the victim is logged in. The browser attaches the session cookies, so the request runs with the victim''s rights: changing an email, making a transfer. Defenses check that the request comes from the site itself: an anti-CSRF token in each form, SameSite cookies, or a check of the Origin header. The OWASP Top 10 listed it in 2007 and 2013.', 'CSRF (Cross-Site Request Forgery)', 'Security, Web, Cookies', ARRAY['WEB'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Meeting format with no agenda set in advance: participants open the sessions they want on a shared board, then join the ones that interest them. The law of two feet says to leave a session where you neither learn nor contribute. Agile communities use it for unconferences and for retrospectives or kick-offs at scale, since the people facing a problem pick what to work on. Created by Harrison Owen in the mid-1980s and described in his book Open Space Technology: A User''s Guide (1997).', 'Open Space Technology (OST)', 'Facilitation, Unconference, Self-organization', ARRAY['AGILE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Two components are connascent when a change in one requires a change in the other for the system to stay correct. Connascence grades coupling: static forms (name, type, meaning, position, algorithm) are weaker than dynamic ones (execution order, timing, value, identity). Refactor strong forms into weaker ones, and keep strong connascence local. Introduced by Meilir Page-Jones in 1992 in Communications of the ACM.', 'Connascence', 'Design, Coupling', ARRAY['DESIGN'], NOW(), 1992)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('The range of ideas a group sees as acceptable at a given time; anything outside it is dismissed as unthinkable. In a software team it explains why a practice such as TDD or pair programming can be rejected outright: arguments rarely move the window in one jump, while small accepted experiments widen it step by step. Described by Joseph P. Overton of the Mackinac Center for Public Policy in the 1990s, and named after him following his death in 2003.', 'Overton window', 'Culture, Change, Influence', ARRAY['AGILE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('The degree of interdependence between modules: how much one must know about another, and change with it. Loose coupling lets a module change, be tested or be replaced without rippling through the code; tight coupling turns a local change into a cascade. It goes with cohesion: aim for low coupling and high cohesion. Introduced by Larry Constantine, and published with Wayne Stevens and Glenford Myers in Structured Design (IBM Systems Journal, 1974).', 'Coupling', 'Design, Coupling, Modularity', ARRAY['DESIGN'], NOW(), 1974)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Code whose control flow twists and tangles like a plate of spaghetti, so that following one path means jumping all over the program. It is hard to read, test and change: a fix in one place breaks another. First said of unstructured programs full of GOTO jumps, the kind Edsger Dijkstra argued against in his 1968 letter Go To Statement Considered Harmful; today it names any code with tangled control flow and dependencies.', 'Spaghetti code', 'Code quality, Complexity, Legacy', ARRAY['CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('A system with no discernible architecture: haphazardly structured, sprawling, held together with duct tape and baling wire. Time pressure, cost, lack of experience and changing requirements make it widespread, and every quick fix makes it harder to change. Named as a pattern by Brian Foote and Joseph Yoder in Big Ball of Mud, presented at PLoP 1997 and later published in Pattern Languages of Program Design 4 (2000).', 'Big ball of mud', 'Architecture, Legacy, Anti-pattern', ARRAY['ARCHITECTURE'], NOW(), 1997)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('A technique where an object receives the collaborators it needs, through its constructor, a setter or a parameter, instead of creating them itself. The code depends on abstractions, so a test can pass a fake and production a real database or HTTP client without changing it. Martin Fowler and IoC advocates chose the name, less generic than inversion of control, in his 2004 article Inversion of Control Containers and the Dependency Injection pattern.', 'Dependency injection', 'Design, Testability, Decoupling', ARRAY['DESIGN'], NOW(), 2004)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('A style and workflow of test-driven development that starts from coarse-grained acceptance tests targeting the behaviour of a service or an API, and stubs only the last mile before the I/O, so that domain and adapter code both run in fast tests. Fine-grained tests come only where they help: the diamond replaces the test pyramid, with more acceptance tests than unit tests. Named by Thomas Pierrain and Bruno Boucard, and presented in Pierrain''s 2021 blog series.', 'Outside-in Diamond TDD', 'Testing, TDD, Acceptance tests', ARRAY['TEST', 'CRAFT'], NOW(), 2021)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('A style of test-driven development, also called classicist or Detroit school, that checks the state or output of the code under test and uses real collaborators whenever possible, keeping test doubles for awkward ones such as a database or an external service. Tests depend on behaviour rather than on calls between objects, so refactoring rarely breaks them, and design emerges while refactoring. Martin Fowler contrasts it with mockist (London school) TDD in Mocks Aren''t Stubs.', 'Chicago school TDD', 'Testing, TDD, Test doubles', ARRAY['TEST', 'CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('A style of test-driven development, also called mockist, that works outside-in: it starts from the behaviour the user needs and uses mock objects to discover the roles of collaborators not written yet. Tests check the messages an object sends rather than the resulting state, which favours Tell, Don''t Ask designs but ties tests to interactions. Developed by early XP adopters in London; Steve Freeman and Nat Pryce describe it in Growing Object-Oriented Software, Guided by Tests (2009).', 'London school TDD', 'Testing, TDD, Mock objects', ARRAY['TEST', 'CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice where the customer, developers and testers agree on the acceptance criteria of a feature as concrete examples, and turn them into executable acceptance tests before writing the code. The failing acceptance test drives development, often wrapping inner TDD cycles, and tells when the feature is done. It builds a shared understanding of the need and leaves a living specification. Markus Gärtner describes it in ATDD by Example (2012).', 'ATDD (Acceptance Test-Driven Development)', 'Testing, Acceptance tests, Collaboration', ARRAY['TEST', 'AGILE'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice that grew out of TDD: tests are named as sentences about the expected behaviour (the class should do something) rather than as tests, and acceptance criteria are written as scenarios in the Given/When/Then form that business and developers share. It answers the usual questions of TDD beginners: where to start, what to test, what to call a test. Dan North introduced it in Introducing BDD (2006), with the template he built with Chris Matts.', 'BDD (Behaviour-Driven Development)', 'Testing, Collaboration, Specification', ARRAY['TEST', 'AGILE'], NOW(), 2006)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Programming workflow where every run of the tests ends in a commit if they pass and a revert to the last green state if they fail. Losing the code on each failure pushes toward very small steps, and the working copy is always green; TCR is a constraint, often practised in katas, rather than a replacement for TDD. Kent Beck described it in his 2018 article test && commit || revert, crediting the idea to Oddmund Strømme, Lars Barlindhaug and Ole Johannessen at a code camp.', 'TCR (test && commit || revert)', 'Workflow, Small steps, Version control', ARRAY['CRAFT', 'TEST'], NOW(), 2018)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Strategic Domain-Driven Design pattern: a translation layer that isolates a bounded context from the model of another system, often a legacy system or an external service. The layer turns the foreign concepts into the terms of its own model through facades, adapters and translators, so the foreign model does not leak into the domain. Eric Evans described it in his 2003 book Domain-Driven Design: Tackling Complexity in the Heart of Software.', 'Anti-corruption layer (ACL)', 'DDD, Integration, Legacy', ARRAY['DDD', 'ARCHITECTURE'], NOW(), 2003)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Idea that visible neglect invites more of it: one broken window left unrepaired signals that nobody cares, and decay spreads. In software, a bad design, a hack or a failing test left in place lowers the bar for the next change; the advice is to fix, or at least board up, each broken window as soon as it is found. James Q. Wilson and George L. Kelling stated the theory in a 1982 article in The Atlantic; Andy Hunt and Dave Thomas applied it to code in The Pragmatic Programmer (1999).', 'Broken windows theory', 'Code quality, Technical debt', ARRAY['CRAFT'], NOW(), 1982)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Regular meeting where developers practise together on a small programming challenge, a kata, to improve their skills through deliberate practice. In a Prepared Kata one person codes a solution in front of the group and explains each step; in a Randori a pair codes while the group follows, switching the people at the keyboard regularly, both with TDD and baby steps. Laurent Bossavit proposed it and started it with Emmanuel Gaillot, building on the code katas of Dave Thomas.', 'Coding dojo', 'Deliberate practice, Kata, TDD', ARRAY['CRAFT'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Design principle stating that a component should behave the way its users expect, given its name, its context and the conventions around it. It applies to user interfaces, APIs and code alike: a getter that writes to the database, or a delete button that only archives, surprises its user, who then makes mistakes or has to read the implementation. Eric S. Raymond listed it as the Rule of Least Surprise in The Art of Unix Programming (2003).', 'Principle of least astonishment (POLA)', 'Design, API design, Usability', ARRAY['DESIGN'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Plain-text language that structures executable specifications, so that business people and developers read the same examples. A feature file groups scenarios written as steps with the keywords Given, When and Then; Background, Scenario Outline and Examples factor out shared steps and data. Each step is matched to a step definition, the code that runs it, so the examples are both documentation and tests. It is the language of Cucumber, used in BDD, and is translated into over 70 languages.', 'Gherkin', 'BDD, Cucumber, Acceptance testing', ARRAY['TEST'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Observation that adding people to a late software project makes it later. Newcomers need time to learn the system and take it from those who already know it; the paths of communication grow as n(n-1)/2 with the size of the team; and many tasks cannot be split, as a pregnancy takes nine months however many women are assigned. Fred Brooks stated it in The Mythical Man-Month (1975), drawing on his experience managing IBM''s OS/360.', 'Brooks''s law', 'Project management, Team, Estimation', ARRAY['SOFTWARE_ENGINEERING'], NOW(), 1975)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Shared language that developers and domain experts build together and use everywhere: in conversations, documents, tests and the code itself, down to the names of classes and methods. Each term has one meaning within a bounded context; when the words of meetings and of the code drift apart, the model is wrong somewhere, and a change in the language is a change to the model. Eric Evans named it in his 2003 book Domain-Driven Design: Tackling Complexity in the Heart of Software.', 'Ubiquitous language', 'DDD, Modelling, Communication', ARRAY['DDD'], NOW(), 2003)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Workshop format for exploring a complex business domain together: domain experts and developers write each meaningful thing that happens in the domain as a domain event on an orange sticky note, put them on a wide modelling surface, then add commands in blue and other notes until the flow of the business shows. Formats range from Big Picture, to explore a whole domain, to Process Modelling and Software Design, down to aggregates and commands. Alberto Brandolini came up with it in 2013.', 'EventStorming', 'DDD, Workshop, Modelling', ARRAY['DDD'], NOW(), 2013)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice where every change that passes the automated pipeline goes to production without a manual release step, leading to many deployments a day. It goes one step beyond continuous delivery, where the code is always releasable but releasing stays a business decision, and relies on a strong test suite, monitoring and automatic rollback. Timothy Fitz described it at IMVU in his 2009 post Continuous Deployment at IMVU: Doing the impossible fifty times a day.', 'Continuous deployment', 'Deployment, Automation, Continuous Delivery', ARRAY['OPS'], NOW(), 2009)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice of keeping the software releasable at all times: every change goes through a deployment pipeline that builds it, tests it and deploys it to production-like environments, so that a release can happen on demand. Releases become small, frequent and low-risk, and releasing stays a business decision; continuous deployment goes one step further and releases every change. Jez Humble and David Farley set it out in their 2010 book Continuous Delivery.', 'Continuous delivery (CD)', 'Deployment pipeline, Release, Automation', ARRAY['OPS'], NOW(), 2010)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Discipline that runs production systems with software engineering: operations problems are solved with code and automation. The business sets each service''s availability target; the error budget, one minus that target, is the unreliability allowed, and how much of it is left decides when releases go out. Ops work is capped at 50% of an SRE''s time. Benjamin Treynor Sloss built it at Google from 2003, as what happens when you ask a software engineer to design an operations team.', 'SRE (Site Reliability Engineering)', 'Reliability, Operations, Error budget', ARRAY['OPS'], NOW(), 2003)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Manifesto that carries the values of the Agile Manifesto toward code quality and the professionalism of developers: not only working software, but also well-crafted software; not only responding to change, but also steadily adding value; not only individuals and interactions, but also a community of professionals; not only customer collaboration, but also productive partnerships. Drafted after a meeting in Libertyville, Illinois, in December 2008, it was published in 2009.', 'Manifesto for Software Craftsmanship', 'Craftsmanship, Professionalism, Agile', ARRAY['CRAFT', 'AGILE'], NOW(), 2009)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Testing approach where a test states a property that must hold for every input, such as reversing a list twice gives back the list, and a tool generates hundreds of random inputs to try to break it; a failing input is shrunk to a minimal counterexample. It finds the edge cases that tests written from a few examples miss. It comes from QuickCheck, described by Koen Claessen and John Hughes in their 2000 paper QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs.', 'Property-based testing', 'Testing, Random inputs, QuickCheck', ARRAY['TEST'], NOW(), 2000)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Founding text of agile, published as the Manifesto for Agile Software Development: individuals and interactions over processes and tools, working software over comprehensive documentation, customer collaboration over contract negotiation, and responding to change over following a plan. The items on the right keep their value, the items on the left are valued more, and twelve principles complete the values. Seventeen people wrote it at Snowbird, Utah, on 11 to 13 February 2001.', 'Agile Manifesto', 'Agile, Values, Principles', ARRAY['AGILE'], NOW(), 2001)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Test of machine intelligence in which a human judge holds text conversations with a person and a machine without knowing which is which; the machine passes if the judge cannot reliably tell them apart. It replaces the vague question of whether machines can think with an observable behaviour, and comes back with every advance in conversational software, up to large language models. Alan Turing proposed it as the imitation game in his 1950 paper Computing Machinery and Intelligence.', 'Turing test', 'Artificial intelligence, Imitation game', ARRAY['AI'], NOW(), 1950)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Abstract model of computation: a head reads and writes symbols on an unbounded tape of cells, moving one cell left or right, following a finite table of states and transitions. Despite its simplicity it can carry out any algorithm, so it defines what is computable; a universal machine can simulate any other from its description, an idea that prefigures the stored-program computer. Alan Turing described it in his 1936 paper On Computable Numbers, with an Application to the Entscheidungsproblem.', 'Turing machine', 'Computability, Model of computation', ARRAY['COMPUTER_SCIENCE', 'AI'], NOW(), 1936)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Principle that objects of a subtype must be usable wherever their base type is expected without breaking the program: a subtype may not strengthen the preconditions, weaken the postconditions or break the invariants of its base type. A square that inherits from a rectangle but cannot set its width and height apart is the classic violation. It is the L of SOLID. Barbara Liskov stated it in her 1987 keynote Data Abstraction and Hierarchy, and formalised it with Jeannette Wing in 1994.', 'Liskov substitution principle (LSP)', 'OOP, Inheritance, SOLID', ARRAY['DESIGN'], NOW(), 1987)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('States that every non-trivial semantic property of programs is undecidable: no algorithm can tell, for every program, whether it halts, never divides by zero or computes a given function. It is why static analysers, linters and type checkers must approximate, accepting false alarms or missed bugs. Henry Gordon Rice proved it in his 1951 doctoral dissertation at Syracuse University, published in 1953 as Classes of Recursively Enumerable Sets and Their Decision Problems.', 'Rice''s theorem', 'Computability, Static analysis, Undecidability', ARRAY['COMPUTER_SCIENCE'], NOW(), 1951)
;


-- Feed subscriptions: ON CONFLICT keeps the seed runnable on a database that already has them
INSERT INTO feed_subscriptions
(url, created_at)
VALUES
    ('https://www.wheresyoured.at/rss/', NOW()),
    ('https://martinfowler.com/feed.atom', NOW()),
    ('https://abailly.github.io/atom.xml', NOW()),
    ('https://blog.octo.com/feed', NOW()),
    ('https://www.arolla.fr/actualites/feed/', NOW()),
    ('https://touilleur-express.fr/feed', NOW()),
    ('https://christophethibaut.com/feed', NOW()),
    ('https://www.craftletter.fr/feeds/all.rss.xml', NOW())
ON CONFLICT (url) DO NOTHING
;


INSERT INTO quotes
(text, author, source, year, tags, themes, created_at)
VALUES
    ('Once you eliminate your number one problem, number two gets a promotion.', 'Gerald M. Weinberg', 'The Secrets of Consulting: A Guide to Giving and Getting Advice Successfully', 1985, 'Consulting, Problem solving', ARRAY['SOFTWARE_ENGINEERING']::text[], NOW())
;


INSERT INTO quotes
(text, author, source, year, tags, themes, created_at)
VALUES
    ('Programs must be written for people to read, and only incidentally for machines to execute.', 'Harold Abelson and Gerald Jay Sussman', 'Structure and Interpretation of Computer Programs', 1985, 'Readability, Code quality', ARRAY['CRAFT', 'COMPUTER_SCIENCE']::text[], NOW()),
    (E'Paradoxically, one way to master the power of a tool is to probe its weaknesses. Thus, we offer the Count-to-Three Principle:\nIf you cannot think of three ways of abusing a tool, you do not understand how to use it.\nFaithful adherence to this principle would protect us from the enthusiasm of the optimizers, maximizers, and other species of perfectionists — but mostly from ourselves.', 'Gerald M. Weinberg', 'An Introduction to General Systems Thinking', 1975, 'Systems thinking, Tools', ARRAY['SOFTWARE_ENGINEERING']::text[], NOW()),
    ('The best designers will use many design patterns that dovetail and intertwine to produce a greater whole.', 'Erich Gamma', NULL, NULL, 'Patterns', ARRAY['DESIGN']::text[], NOW()),
    ('All models are wrong but some are useful.', 'George E. P. Box', 'Robustness in the Strategy of Scientific Model Building', 1979, 'Modelling', ARRAY['DESIGN']::text[], NOW()),
    ('Programming is the art of telling another human being what one wants the computer to do.', 'Donald E. Knuth', NULL, NULL, 'Literate programming, Communication', ARRAY['CRAFT']::text[], NOW()),
    ('Any fool can write code that a computer can understand. Good programmers write code that humans can understand.', 'Martin Fowler', 'Refactoring: Improving the Design of Existing Code', 1999, 'Readability, Clean code', ARRAY['CRAFT']::text[], NOW()),
    ('The best programs are written so that computing machines can perform them quickly and so that human beings can understand them clearly. A programmer is ideally an essayist who works with traditional aesthetic and literary forms as well as mathematical concepts, to communicate the way that an algorithm works and to convince a reader that the results will be correct.', 'Donald E. Knuth', NULL, NULL, 'Literate programming, Readability', ARRAY['CRAFT', 'COMPUTER_SCIENCE']::text[], NOW()),
    ('No matter how it looks at first, it''s always a people problem.', 'Gerald M. Weinberg', 'The Secrets of Consulting: A Guide to Giving and Getting Advice Successfully', 1985, 'Consulting, Culture', ARRAY['SOFTWARE_ENGINEERING']::text[], NOW())
;


INSERT INTO quotes
(text, author, source, year, tags, themes, created_at)
VALUES
    ('Before you diagnose yourself with depression or low self-esteem, first make sure that you are not, in fact, just surrounded by assholes.', 'William Gibson (attribution incertaine)', NULL, NULL, 'Culture', '{}', NOW())
;


INSERT INTO quotes
(text, author, source, year, tags, themes, created_at)
VALUES
    (E'To have the same ideas about things which others have, to be like-minded with them, and thus to be really members of a social group, is therefore to attach the same meanings to things and to acts which others attach.\nIn a shared activity, each person refers what he is doing to what the other is doing and vice-versa. […] A pin may pass in the course of its manufacture through the hands of many persons. But each may do his part without knowledge of what others do or without any reference to what they do […]. There is, in this case, no common consequence to which the several acts are referred, and hence no genuine intercourse or association, in spite of juxtaposition, and in spite of the fact that their respective doings contribute to a single outcome.\nBut if each views the consequences of his own acts as having a bearing upon what others are doing and takes into account the consequences of their behavior upon himself, then there is a common mind; a common intent in behavior. There is an understanding set up between the different contributors; and this common understanding controls the action of each.', 'John Dewey', 'Democracy and Education: An Introduction to the Philosophy of Education', 1916, 'Collaboration, Communication', ARRAY['AGILE']::text[], NOW())
;


INSERT INTO quotes
(text, author, source, year, tags, themes, created_at)
VALUES
    ('Beware of bugs in the above code; I have only proved it correct, not tried it.', 'Donald E. Knuth', 'Notes on the van Emde Boas construction of priority deques: An instructive use of recursion', 1977, 'Proof, Testing', ARRAY['TEST', 'COMPUTER_SCIENCE']::text[], NOW()),
    ('Thus even though our programs are carefully handcrafted discrete collections of symbols, mosaics of interlocking functions, they continually evolve: we change them as our perception of the model deepens, enlarges, generalizes until the model ultimately attains a metastable place within still another model with which we struggle.', 'Alan J. Perlis', 'Foreword to Structure and Interpretation of Computer Programs', 1985, 'Change, Modelling', ARRAY['DESIGN', 'COMPUTER_SCIENCE']::text[], NOW()),
    ('The present discussion is a contribution to the understanding of what programming is. It suggests that programming properly should be regarded as an activity by which the programmers form or achieve a certain kind of insight, a theory, of the matters at hand. This suggestion is in contrast to what appears to be a more common notion, that programming should be regarded as a production of a program and certain other texts.', 'Peter Naur', 'Programming as Theory Building', 1985, 'Theory building, Knowledge sharing', ARRAY['SOFTWARE_ENGINEERING']::text[], NOW())
;


INSERT INTO quotes
(text, author, source, year, tags, themes, created_at)
VALUES
    ('Talk is cheap. Show me the code.', 'Linus Torvalds', 'linux-kernel mailing list', 2000, 'Open source, Pragmatism', ARRAY['CRAFT']::text[], NOW())
;


INSERT INTO gloses
(description, title, tags, themes, created_at)
VALUES
    ('Architecture style in which components communicate by publishing and reacting to events, records that something happened. Producers do not know their consumers, so services stay loosely coupled and evolve apart, at the price of eventual consistency and flows that are harder to trace. Martin Fowler''s 2017 article What do you mean by "Event-Driven"? separates four patterns behind the name: event notification, event-carried state transfer, event sourcing and CQRS.', 'Event-driven architecture (EDA)', 'Architecture, Events, Messaging', ARRAY['ARCHITECTURE'], NOW())
;


INSERT INTO food
(title, url, description, author, media_type, tags, themes, created_at, updated_at)
VALUES
    ('‘Winning’ AI Arms Races: Then What?', 'https://gwern.net/blog/2024/winning-arms-races', 'Essay asking the advocates of an AI arms race, or of a Manhattan Project for AGI, to state their exit plan: once one side reaches AGI first, what does it do while its rivals, such as China, race to catch up? Hacking the rival programs, lobbying for strikes on them, sharing or licensing the AI, or enjoying a year of growth: none of the options it lists is a credible plan, nor is asking the AGIs for ideas. The arms race advocates must say which policies they think feasible before a real policy debate can start.', 'Gwern', 'ARTICLE', 'AGI, Arms race, AI policy', ARRAY['AI']::text[], NOW(), NOW())
;


INSERT INTO food
(title, url, description, author, media_type, tags, themes, created_at, updated_at)
VALUES
    ('The Mythical Man-Month in the age of AI', 'https://j11g.com/the-mythical-man-month-in-the-age-of-ai', 'Blog post asking whether Brooks''s law, stated by Fred Brooks in The Mythical Man-Month (1975), still holds when the extra hands are AI agents. Onboarding, stand-ups and office politics seem to vanish, but the law has mutated rather than disappeared: sequential tasks stay sequential, the overhead moves from managing people to managing agents, and a human still has to define done, review the code, catch hallucinations and stitch the pieces together. Many agents on one codebase without clear orchestration rewrite each other''s work. Its 2026 version of the law: adding agents to a project with unclear requirements gets you the wrong answer faster.', 'Jan van den Berg', 'ARTICLE', 'Brooks''s law, AI agents, Project management', ARRAY['AI', 'SOFTWARE_ENGINEERING']::text[], NOW(), NOW()),
    ('AI made me doubt everything about programming', 'https://www.youtube.com/watch?v=0-6-f94n_9M', 'Talk by Felienne Hermans at DDD Europe 2026. Against the discourse of 2025 that makes AI seem unequivocally good, it asks what AI is for and whether it can be used for programming, and proposes an alternate history of AI, of programming and of its epistemological development.', 'Felienne Hermans', 'VIDEO', 'Programming, Epistemology, DDD Europe', ARRAY['AI', 'SOFTWARE_ENGINEERING']::text[], NOW(), NOW())
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Discipline of building programs only from sequence, selection (if) and iteration (loops), with one entry and one exit per block, instead of jumping around with goto. Control flow then follows the text, so a program can be read, reasoned about and changed piece by piece. Corrado Böhm and Giuseppe Jacopini proved in 1966 that these three structures suffice; Edsger W. Dijkstra''s 1968 letter Go To Statement Considered Harmful made the case for it.', 'Structured programming', 'Control flow, Goto, Readability', ARRAY['SOFTWARE_ENGINEERING', 'COMPUTER_SCIENCE'], NOW(), 1966)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Paradigm in which a program is made of objects that bundle data with the operations on it, created from classes and specialised by inheritance. It keeps related state and behaviour together and lets new kinds of objects reuse and extend existing ones. Simula 67, designed by Ole-Johan Dahl and Kristen Nygaard at the Norwegian Computing Center, introduced classes, objects, subclasses and virtual procedures; Smalltalk and C++ followed it.', 'Object-oriented programming (OOP)', 'Objects, Classes, Inheritance', ARRAY['DESIGN', 'COMPUTER_SCIENCE'], NOW(), 1967)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Synchronisation primitive holding a counter that processes change only through two atomic operations: P waits until the counter is positive and decrements it, V increments it. A binary semaphore guards a critical section; a counting one limits access to a pool of resources. Locks, condition variables and connection pools still rest on the idea. Edsger W. Dijkstra described it around 1965 in Cooperating Sequential Processes (EWD 123).', 'Semaphore', 'Concurrency, Synchronisation, Operating systems', ARRAY['COMPUTER_SCIENCE'], NOW(), 1965)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Guarantee that at most one process or thread at a time executes a critical section, the code that touches a shared resource. Without it, concurrent updates interleave and corrupt data in race conditions that are hard to reproduce. Every lock is a mutual exclusion mechanism. Edsger W. Dijkstra stated the problem and gave the first solution for any number of processes in Solution of a Problem in Concurrent Programming Control (CACM, 1965).', 'Mutual exclusion (mutex)', 'Concurrency, Critical section, Locks', ARRAY['COMPUTER_SCIENCE'], NOW(), 1965)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Architecture style that organises a system as a stack of layers, each using only the services of the layers below and offering a more abstract service to the ones above. Each layer can be understood, built and tested on its own, at the price of indirection. Edsger W. Dijkstra and his team built the THE multiprogramming system at the Technische Hogeschool Eindhoven this way, described in The Structure of the THE-Multiprogramming System (CACM, 1968).', 'Layered architecture', 'Layers, Abstraction, Operating systems', ARRAY['ARCHITECTURE'], NOW(), 1968)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Idea that software should be assembled from reusable, interchangeable parts with documented interfaces, chosen from catalogues, rather than written from scratch for each system. Libraries, packages and package managers carry it on. Douglas McIlroy proposed it in Mass Produced Software Components, his talk at the 1968 NATO Software Engineering Conference in Garmisch, the conference that popularised the term software engineering.', 'Software components', 'Reuse, Libraries, Components', ARRAY['ARCHITECTURE', 'SOFTWARE_ENGINEERING'], NOW(), 1968)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Formal system for proving programs correct with triples {P} C {Q}: if precondition P holds before command C runs, postcondition Q holds after it. Rules for each construct, such as loops with their invariants, let correctness be derived step by step. Assertions, design by contract and program verifiers descend from it. Robert W. Floyd laid its base in Assigning Meanings to Programs (1967); C. A. R. Hoare stated it in An Axiomatic Basis for Computer Programming (CACM, 1969).', 'Hoare logic', 'Correctness, Formal methods, Assertions', ARRAY['COMPUTER_SCIENCE'], NOW(), 1969)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Method of writing a program by starting from a short, abstract statement of what it must do and refining each step into more detailed instructions, one decision at a time, until the steps can be written in the target language. Each refinement is small enough to check, and the design decisions stay visible. Niklaus Wirth described it in Program Development by Stepwise Refinement (CACM, 1971), working through the eight queens problem.', 'Stepwise refinement', 'Top-down design, Decomposition, Structured programming', ARRAY['DESIGN'], NOW(), 1971)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Principle of decomposing a system into modules so that each one hides a design decision likely to change, such as a data format or an algorithm, behind a stable interface. A change to that decision then stays inside one module. It is the root of encapsulation and of good modular design. David Parnas stated it in On the Criteria To Be Used in Decomposing Systems into Modules (CACM, 1972), comparing two decompositions of a KWIC index program.', 'Information hiding', 'Modularity, Encapsulation, Interfaces', ARRAY['DESIGN'], NOW(), 1972)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('The degree to which the elements of a module belong together because they serve one purpose. A highly cohesive module does one thing, so it is easier to name, understand, test and change; a module of unrelated parts changes for many reasons. Its scale runs from coincidental cohesion, the weakest, to functional cohesion, the strongest. It goes with coupling: aim for high cohesion and low coupling. Introduced by Larry Constantine in Structured Design (1974), with Wayne Stevens and Glenford Myers.', 'Cohesion', 'Design, Modularity, Responsibility', ARRAY['DESIGN'], NOW(), 1974)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('A type defined only by the operations that can be applied to its values and their behaviour, not by its representation: a stack is push, pop and top, whatever the array or list behind them. Code that uses it cannot depend on the representation, which can then change freely. It underlies classes, modules and interfaces. Barbara Liskov and Stephen Zilles introduced it in Programming with Abstract Data Types (1974), and Liskov''s language CLU built on it.', 'Abstract data type (ADT)', 'Abstraction, Encapsulation, Types', ARRAY['DESIGN', 'COMPUTER_SCIENCE'], NOW(), 1974)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Pattern that splits a user interface into the model, which holds the data and rules of the domain, the view, which presents it, and the controller, which turns user input into changes to the model. Several views can show the same model, and the domain stays free of display code. Most web and desktop frameworks use a variant of it. Trygve Reenskaug created it at Xerox PARC in 1979 for Smalltalk.', 'Model-View-Controller (MVC)', 'User interface, Separation of concerns, Patterns', ARRAY['ARCHITECTURE'], NOW(), 1979)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Data model in which data is stored as relations, tables of rows, and queried by operations on those relations, without the program knowing how the data is stored or navigating pointers. Applications are then independent of the physical storage, and queries can be declared rather than coded. It is the basis of relational databases. Edgar F. Codd proposed it at IBM in A Relational Model of Data for Large Shared Data Banks (CACM, 1970).', 'Relational model', 'Relations, Tables, Data independence', ARRAY['DATABASE'], NOW(), 1970)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Declarative language for defining, querying and changing data in relational databases: a query says which rows are wanted, and the database chooses how to find them. It became the common language of relational databases and is standardised by ANSI since 1986 and ISO since 1987. Donald Chamberlin and Raymond Boyce designed it at IBM as SEQUEL, described in SEQUEL: A Structured English Query Language (1974), for the System R project, then renamed it SQL.', 'SQL (Structured Query Language)', 'Query language, Relational databases, Declarative', ARRAY['DATABASE'], NOW(), 1974)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Way of modelling the data of a domain as entities, the things it is about, their attributes, and the relationships between them, with their cardinalities, drawn in ER diagrams. It describes the information before choosing tables, so business people and developers can discuss it, and it maps simply onto a relational schema. Peter Chen introduced it in The Entity-Relationship Model: Toward a Unified View of Data (ACM Transactions on Database Systems, 1976).', 'Entity-relationship model (ER)', 'Data modelling, Diagrams, Entities', ARRAY['DATABASE', 'DESIGN'], NOW(), 1976)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Development process in which requirements, design, implementation, testing and operation follow one another, each phase finished before the next starts. Feedback comes late, so errors in the requirements surface once they cost most to fix: agile methods were built against it. It is usually traced to Winston W. Royce''s paper Managing the Development of Large Software Systems (1970), which never used the word waterfall and called the strictly sequential version risky.', 'Waterfall model', 'Process, Phases, Project management', ARRAY['SOFTWARE_ENGINEERING'], NOW(), 1970)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Observations on how software in real use evolves. Among them, continuing change: such a system must be adapted continually or it becomes less satisfactory; and increasing complexity: as it changes, its complexity grows unless work is done to reduce it. They explain why maintenance never ends and why refactoring is needed. Meir M. Lehman formulated them from 1974, from his studies with László Belady of the successive releases of IBM''s OS/360.', 'Lehman''s laws of software evolution', 'Evolution, Maintenance, Complexity', ARRAY['SOFTWARE_ENGINEERING'], NOW(), 1974)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Formal review in which a small team examines a design or code against entry and exit criteria, in a meeting led by a moderator with set roles, such as author and reader, to find defects before testing. Defects found are recorded and their fixes followed up. It showed that finding errors early costs less, and code reviews descend from it. Michael Fagan described it at IBM in Design and Code Inspections to Reduce Errors in Program Development (IBM Systems Journal, 1976).', 'Fagan inspection', 'Code review, Quality, Defects', ARRAY['CRAFT', 'SOFTWARE_ENGINEERING'], NOW(), 1976)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Metric counting the linearly independent paths through a piece of code, computed from its control-flow graph as M = E − N + 2P (edges, nodes, connected components), roughly the number of decisions plus one. A high value signals code that is hard to understand and needs many tests to cover its paths. Linters still flag functions above a threshold. Thomas McCabe defined it in A Complexity Measure (IEEE Transactions on Software Engineering, 1976), suggesting a limit of 10.', 'Cyclomatic complexity', 'Metrics, Complexity, Testing', ARRAY['TEST', 'SOFTWARE_ENGINEERING'], NOW(), 1976)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Measure of the size of software by the functionality it provides to its users, counting its inputs, outputs, inquiries, internal files and external interfaces, each weighted by complexity, rather than its lines of code. The count does not depend on the language, so it serves to estimate effort and compare productivity. Allan Albrecht introduced it at IBM in Measuring Application Development Productivity (1979); the IFPUG, founded in 1986, maintains the counting rules.', 'Function points', 'Estimation, Metrics, Size', ARRAY['SOFTWARE_ENGINEERING'], NOW(), 1979)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Test design technique that chooses inputs at the edges of each equivalence class, the ranges of inputs the program should treat alike: just below, on and just above each limit, since errors cluster there, as off-by-one mistakes do. With equivalence partitioning, it gives few tests that catch many defects. Glenford Myers described both in The Art of Software Testing (1979), which defined testing as the process of executing a program with the intent of finding errors.', 'Boundary value analysis', 'Test design, Black-box testing, Edge cases', ARRAY['TEST'], NOW(), 1979)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice and tools that record every change to a set of files, who made it and when, so that any earlier version can be restored, compared or branched. It lets several developers work on the same code, find when a bug came in, and is the base of code review and continuous integration. Marc Rochkind wrote SCCS (Source Code Control System) at Bell Labs in 1972, described in The Source Code Control System (1975); RCS, CVS, Subversion and Git followed.', 'Version control', 'Source control, History, Collaboration', ARRAY['OPS', 'CRAFT'], NOW(), 1972)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Design approach of writing small programs that each do one thing well and combining them, the output of one becoming the input of the next through pipes. Simple, composable tools solve problems nobody planned for. Douglas McIlroy proposed pipes, which Ken Thompson added to Unix in 1973. McIlroy summed it up: write programs that do one thing and do it well, write programs to work together, write programs to handle text streams.', 'Unix philosophy', 'Composition, Pipes, Simplicity', ARRAY['DESIGN', 'CRAFT'], NOW(), 1973)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Automating the steps that turn source code into a runnable product, such as compiling, linking and packaging, from a description of the targets and their dependencies. A build tool rebuilds only what changed and gives the same result on every machine, which continuous integration needs. Stuart Feldman wrote Make at Bell Labs in 1976: a Makefile lists targets and their prerequisites, and Make rebuilds a target older than them. It received the ACM Software System Award in 2003.', 'Build automation', 'Build, Make, Dependencies', ARRAY['OPS'], NOW(), 1976)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Model of concurrent computation in which actors, independent entities with private state, communicate only by sending asynchronous messages. In reply to a message, an actor can change its state, send messages and create actors. With no shared memory there are no locks, and actors can be spread across machines. Erlang and Akka are built on it. Carl Hewitt, Peter Bishop and Richard Steiger introduced it in A Universal Modular ACTOR Formalism for Artificial Intelligence (IJCAI, 1973).', 'Actor model', 'Concurrency, Message passing, Distribution', ARRAY['ARCHITECTURE', 'COMPUTER_SCIENCE'], NOW(), 1973)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Synchronisation construct that bundles shared data with the procedures that access it and lets only one process run them at a time, with condition variables to wait for a state. Mutual exclusion then comes from the structure of the code rather than from scattered locks. Java''s synchronized methods follow it. Per Brinch Hansen proposed it in Operating System Principles (1973) and C. A. R. Hoare developed it in Monitors: An Operating System Structuring Concept (CACM, 1974).', 'Monitor', 'Concurrency, Synchronisation, Locks', ARRAY['COMPUTER_SCIENCE'], NOW(), 1974)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Model of concurrency in which sequential processes share no memory and interact only by passing messages through synchronous channels, both sides meeting at each communication. Programs are then built by composing processes, and their behaviour can be reasoned about formally. The occam language and Go''s goroutines and channels draw on it. C. A. R. Hoare introduced it in Communicating Sequential Processes (CACM, 1978), then developed it in a book of the same name (1985).', 'CSP (Communicating Sequential Processes)', 'Concurrency, Message passing, Channels', ARRAY['COMPUTER_SCIENCE'], NOW(), 1978)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Name given in the late 1960s to the gap between the power of computers and the ability to program them: large projects ran over budget and schedule, and delivered software that was unreliable and hard to maintain. It is why software engineering became a discipline, and the problems it named are still with us. The term spread from the 1968 NATO Software Engineering Conference in Garmisch; Edsger W. Dijkstra traced its cause in his 1972 Turing Award lecture, The Humble Programmer.', 'Software crisis', 'Software engineering, History, Project failure', ARRAY['SOFTWARE_ENGINEERING'], NOW(), 1968)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Method that tells the normal variation of a process from a real change in it. A control chart plots a measure over time between limits computed from the process itself: points inside come from common causes, built into the system, while a point outside signals a special cause worth looking for. Treating noise as a signal makes things worse. In software it reads cycle times, build durations or error rates. Walter A. Shewhart created the control chart at Bell Telephone Laboratories in 1924.', 'Statistical process control (SPC)', 'Quality, Variation, Metrics', ARRAY['SOFTWARE_ENGINEERING'], NOW(), 1924)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Loop of continuous improvement: plan a change and predict its result, do it on a small scale, check the outcome against the prediction, then act: adopt, adapt or drop it before the next turn. Retrospectives and the short cycles of TDD share its shape: learn from small, frequent experiments. It grew from the cycle of specification, production and inspection that Walter A. Shewhart described in 1939; W. Edwards Deming taught it in Japan from 1950 and later called it PDSA, Plan-Do-Study-Act.', 'PDCA (Plan-Do-Check-Act)', 'Continuous improvement, Feedback, Quality', ARRAY['AGILE'], NOW(), 1939)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Principle of preventing defects while the work is done instead of finding them at the end: inspection sorts the defects already made, it does not stop the next ones. In software, TDD, pairing, continuous integration and checks on each commit catch a mistake within minutes, while cheap to fix. It restates the third of W. Edwards Deming''s 14 points, cease dependence on inspection to achieve quality, and is a principle of Implementing Lean Software Development (2006) by Mary and Tom Poppendieck.', 'Build quality in', 'Quality, Lean, Prevention', ARRAY['TEST'], NOW(), NULL)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Practice in which any developer may change any part of the code, and every developer answers for all of it: nobody waits for the owner of a module, and knowledge spreads across the team, raising its bus factor. It needs safety nets, a shared coding standard, automated tests and continuous integration, so that a change far from home breaks nothing unseen. Kent Beck made it one of the twelve practices of Extreme Programming in Extreme Programming Explained (1999).', 'Collective code ownership', 'XP, Collaboration, Ownership', ARRAY['AGILE'], NOW(), 1999)
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Model for organizing software teams around a fast flow of change. It names four team types, stream-aligned teams that deliver for a business stream, helped by enabling, complicated-subsystem and platform teams, and three ways for them to interact: collaboration, X-as-a-Service and facilitating. A team owns no more than its cognitive load allows, and teams are shaped for the architecture wanted, after Conway''s law. From Team Topologies (2019) by Matthew Skelton and Manuel Pais.', 'Team Topologies', 'Team, Organisation, Fast flow', ARRAY['ARCHITECTURE'], NOW(), 2019)
;


INSERT INTO food
(title, url, description, author, media_type, tags, themes, created_at, updated_at)
VALUES
    ('Accélérer le développement : une histoire de plomberie', 'https://blog.octo.com/accelerer-le-developpement--une-histoire-de-plomberie', 'Blog post arguing that asking for the ROI of an engineering practice, when adding two developers needs none, is a polite no. Seen as plumbing, development is a pipe whose narrowest stage, the bottleneck of the Theory of Constraints, sets the throughput of the whole team: widening the other stages does not help. That bottleneck is rarely typing code, so hiring developers or maximising coding time only adds communication overhead. Rework from misunderstandings and programming errors wastes the bottleneck, and Three Amigos, Example Mapping, TDD and pair and mob programming remove it. It invites teams to find their bottleneck and trace where their rework comes from.', 'Etienne Girot', 'ARTICLE', 'Theory of Constraints, Engineering practices, ROI', ARRAY['CRAFT', 'SOFTWARE_ENGINEERING']::text[], NOW(), NOW())
;


INSERT INTO gloses
(description, title, tags, themes, created_at, introduction_year)
VALUES
    ('Neural network trained on vast amounts of text to predict the next token, which lets it generate text and code, answer questions and follow instructions. In software engineering it powers code assistants and agents, but its output is plausible rather than guaranteed correct: it can invent APIs or facts, so tests and review stay essential. LLMs rest on the Transformer of Attention Is All You Need (Vaswani et al., 2017); OpenAI''s GPT and Google''s BERT (2018) were early ones.', 'LLM (Large language model)', 'Machine learning, Transformer, Code generation', ARRAY['AI'], NOW(), 2018)
;
