-- ============================================================================
-- Extra dummy data for InternHub (every person and company here is made up)
--
-- Run it after database.sql:
--   mysql -u root -p internship_portal < sample-data.sql
--
-- It only adds rows. Nothing already in the database is changed or removed, and
-- running it again does not create duplicates.
-- Deadlines are counted from the day you run it, so the listings start out open.
--
-- Every student here logs in with student123, every company with company123.
-- ============================================================================

SET NAMES utf8mb4;
START TRANSACTION;

SET @student_password = '$2b$10$k1D0c67q1/4C10C5fySgX.yQDMIpfYnJxtOa2dTPXnhTv/vzf47da';
SET @company_password = '$2b$10$gaW.mchsMAYbelz3cg3n..1.wofnjtHolOKQP53YRyvJDXnY4mkqq';

-- Students (the last one is deactivated, to show how that looks to an admin)
INSERT IGNORE INTO students (full_name, email, password, phone, college, degree, graduation_year, skills, status, created_at) VALUES
('Sneha Iyer', 'sneha.iyer@student.example.com', @student_password, '9000000011', 'Marina College of Engineering, Chennai', 'B.E. Information Technology', 2028, 'Python, SQL, Pandas, Excel', 'active', NOW() - INTERVAL 41 DAY),
('Arjun Reddy', 'arjun.reddy@student.example.com', @student_password, '9000000012', 'Deccan Institute of Technology, Hyderabad', 'B.Tech Computer Science', 2027, 'Java, Spring Boot, MySQL, Git', 'active', NOW() - INTERVAL 38 DAY),
('Fatima Khan', 'fatima.khan@student.example.com', @student_password, '9000000013', 'Riverside Arts and Science College, Lucknow', 'BBA', 2027, 'Excel, Presentations, Market Research', 'active', NOW() - INTERVAL 33 DAY),
('Karan Mehta', 'karan.mehta@student.example.com', @student_password, '9000000014', 'Sabarmati Technical University, Ahmedabad', 'B.Tech Electrical', 2028, 'C, Python, Arduino, MATLAB', 'active', NOW() - INTERVAL 29 DAY),
('Ananya Das', 'ananya.das@student.example.com', @student_password, '9000000015', 'Hooghly School of Design, Kolkata', 'B.Des', 2029, 'Figma, Illustration, User Research', 'active', NOW() - INTERVAL 24 DAY),
('Joel Fernandes', 'joel.fernandes@student.example.com', @student_password, '9000000016', 'Zuari College, Goa', 'BCA', 2027, 'HTML, CSS, JavaScript, React', 'active', NOW() - INTERVAL 20 DAY),
('Meera Nambiar', 'meera.nambiar@student.example.com', @student_password, '9000000017', 'Malabar Engineering College, Kozhikode', 'B.Tech Computer Science', 2028, 'Linux, Networking, Python, Wireshark', 'active', NOW() - INTERVAL 15 DAY),
('Harpreet Singh', 'harpreet.singh@student.example.com', @student_password, '9000000018', 'Sutlej University, Ludhiana', 'MBA', 2027, 'Sales, Excel, Public Speaking', 'active', NOW() - INTERVAL 11 DAY),
('Tanvi Joshi', 'tanvi.joshi@student.example.com', @student_password, '9000000019', 'Mula College of Commerce, Pune', 'BA Mass Communication', 2028, 'Writing, Instagram, Canva, Video Editing', 'active', NOW() - INTERVAL 6 DAY),
('Dev Malhotra', 'dev.malhotra@student.example.com', @student_password, '9000000020', 'Capital Institute of Studies, Delhi', 'B.Sc Computer Science', 2027, 'C++, Python', 'inactive', NOW() - INTERVAL 45 DAY);

-- Companies (the last one is deactivated, so its listing stays hidden from students)
INSERT IGNORE INTO companies (company_name, email, password, phone, industry, location, website, description, status, created_at) VALUES
('Kaveri CareTech', 'people@kavericare.example.com', @company_password, '9000000101', 'Healthcare Software', 'Chennai', 'https://kavericare.example.com', 'We make appointment and records software for small clinics. There are 22 of us, and most of our customers are doctors who would rather not think about software.', 'active', NOW() - INTERVAL 40 DAY),
('Banyan Route Logistics', 'hiring@banyanroute.example.com', @company_password, '9000000102', 'Logistics', 'Gurugram', 'https://banyanroute.example.com', 'We run overnight parcel delivery between 60 towns in north India, with our own routing and tracking software.', 'active', NOW() - INTERVAL 36 DAY),
('Dabba Street Foods', 'hello@dabbastreet.example.com', @company_password, '9000000103', 'Food & Beverage', 'Mumbai', 'https://dabbastreet.example.com', 'We deliver home-style lunches to offices across Mumbai. The kitchen opens at 5 am, but the office does not.', 'active', NOW() - INTERVAL 31 DAY),
('GyaanShelf', 'team@gyaanshelf.example.com', @company_password, '9000000104', 'Education', 'Jaipur', 'https://gyaanshelf.example.com', 'GyaanShelf is a study app for class 9 to 12 students, with lessons in Hindi and English.', 'active', NOW() - INTERVAL 27 DAY),
('FortNest Security', 'careers@fortnest.example.com', @company_password, '9000000105', 'Cybersecurity', 'Noida', 'https://fortnest.example.com', 'We test websites and networks for security problems and help companies fix what we find.', 'active', NOW() - INTERVAL 22 DAY),
('Urja Grid Systems', 'jobs@urjagrid.example.com', @company_password, '9000000106', 'Clean Energy', 'Ahmedabad', 'https://urjagrid.example.com', 'We build monitoring devices and dashboards for rooftop solar systems in homes, schools and small factories.', 'active', NOW() - INTERVAL 18 DAY),
('Quick Hire Zone', 'contact@quickhirezone.example.com', @company_password, '9000000107', 'Recruitment', 'Delhi', '', 'Recruitment agency. This account was deactivated because its listing asked students for a deposit.', 'inactive', NOW() - INTERVAL 12 DAY);

-- Internships: matched to their company by email
CREATE TEMPORARY TABLE new_internships (
    company_email VARCHAR(150), title VARCHAR(150), category VARCHAR(80), location VARCHAR(120), work_mode VARCHAR(10),
    duration VARCHAR(60), stipend VARCHAR(60), skills VARCHAR(255), openings INT, closes_in INT, posted_ago INT,
    description TEXT, responsibilities TEXT, status VARCHAR(10)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO new_internships VALUES
('people@kavericare.example.com', 'Python Backend Intern', 'Software Engineering', 'Chennai', 'Hybrid', '6 Months', 'Rs. 18,000 / month', 'Python, SQL, REST APIs, Git', 2, 24, 9,
 'Help build the appointment reminders that go out to about 40,000 patients a month. You will work with two backend developers and sit in on calls with clinics.',
 'Write and test API endpoints in Python. Fix bugs reported by clinics. Keep the API notes up to date.', 'Open'),
('people@kavericare.example.com', 'Product Design Intern', 'UI/UX Design', 'Chennai', 'Onsite', '3 Months', 'Rs. 12,000 / month', 'Figma, User Interviews, Prototyping', 1, 12, 5,
 'Our booking screen confuses older patients. Spend three months watching how people use it and designing something better.',
 'Visit clinics and watch patients book appointments. Sketch and prototype new screens in Figma. Test your designs with real patients.', 'Open'),
('hiring@banyanroute.example.com', 'Operations Analyst Intern', 'Business & Management', 'Gurugram', 'Onsite', '4 Months', 'Rs. 14,000 / month', 'Excel, Communication, Problem Solving', 3, 18, 8,
 'Find out why parcels arrive late and what we can do about it. You will spend time in the warehouse as well as in spreadsheets.',
 'Track late deliveries by route every week. Talk to drivers and hub managers about delays. Present one improvement to the operations head each month.', 'Open'),
('hiring@banyanroute.example.com', 'Data Analyst Intern', 'Data Science', 'Gurugram', 'Hybrid', '6 Months', 'Rs. 20,000 / month', 'SQL, Python, Power BI', 2, 35, 3,
 'Work with two years of delivery data to help us plan routes and predict busy days.',
 'Write SQL queries for daily reports. Build and maintain Power BI dashboards. Compare predicted delivery times with actual ones.', 'Open'),
('hello@dabbastreet.example.com', 'Social Media Intern', 'Digital Marketing', 'Mumbai', 'Hybrid', '2 Months', 'Rs. 8,000 / month', 'Instagram, Writing, Canva, Video Editing', 1, 5, 14,
 'Run our Instagram for two months. You will need to like food, and not mind filming in a noisy kitchen.',
 'Plan and post four times a week. Film short videos with the kitchen team. Reply to comments and messages.', 'Open'),
('hello@dabbastreet.example.com', 'Business Development Intern', 'Business & Management', 'Mumbai', 'Onsite', '3 Months', 'Rs. 10,000 / month plus incentives', 'Communication, Sales, Excel', 4, 21, 6,
 'Visit offices around Andheri and Lower Parel and sign them up for lunch deliveries.',
 'Meet office managers and offer free tastings. Keep the list of leads up to date. Share customer feedback with the kitchen.', 'Open'),
('team@gyaanshelf.example.com', 'React Developer Intern', 'Web Development', 'Jaipur', 'Remote', '4 Months', 'Rs. 15,000 / month', 'JavaScript, React, HTML, CSS', 2, 28, 2,
 'Build quiz and revision pages used by school students, many of them on slow phones. Fast pages matter here more than fancy ones.',
 'Build new quiz pages in React. Make existing pages load faster on low-end phones. Review code with a senior developer twice a week.', 'Open'),
('team@gyaanshelf.example.com', 'Hindi Content Writing Intern', 'Digital Marketing', 'Jaipur', 'Remote', '2 Months', 'Rs. 7,000 / month', 'Hindi Writing, Editing, Research', 3, 9, 11,
 'Write short science explanations in simple Hindi for class 9 and 10 students.',
 'Write five short lessons a week. Check facts against school textbooks. Edit lessons written by other interns.', 'Open'),
('careers@fortnest.example.com', 'Security Testing Intern', 'Cybersecurity', 'Noida', 'Onsite', '6 Months', 'Rs. 22,000 / month', 'Networking, Linux, Python, Web Security Basics', 2, 30, 4,
 'Learn how security testing is done on real websites, with the owner''s written permission every time. We will train you, but you should already be comfortable with Linux.',
 'Help test client websites for common weaknesses. Write clear reports that non-technical people can follow. Recheck problems after they are fixed.', 'Open'),
('careers@fortnest.example.com', 'Security Operations Intern', 'Cybersecurity', 'Noida', 'Hybrid', '3 Months', 'Rs. 16,000 / month', 'Networking, Log Analysis, Attention to Detail', 2, 16, 7,
 'Join the team that watches client systems for unusual activity and works out which alerts matter.',
 'Review alerts during the day shift. Pass real problems to a senior analyst. Keep a record of false alarms.', 'Open'),
('jobs@urjagrid.example.com', 'IoT Cloud Intern', 'Cloud & DevOps', 'Ahmedabad', 'Onsite', '5 Months', 'Rs. 16,000 / month', 'Linux, Python, MQTT, Git', 1, 26, 10,
 'Around 3,000 of our solar monitors send readings every minute. Help keep the servers behind them healthy.',
 'Watch server health and set up alerts. Write scripts for routine maintenance. Test firmware updates on devices in the lab.', 'Open'),
('jobs@urjagrid.example.com', 'Dashboard Developer Intern', 'Web Development', 'Ahmedabad', 'Hybrid', '3 Months', 'Rs. 13,000 / month', 'JavaScript, Charts, HTML, CSS', 2, 40, 1,
 'Schools use our dashboard to show pupils how much power their roof made today. Help make it clearer and more fun to use.',
 'Build charts for daily and monthly energy use. Fix layout problems on phones and tablets. Collect feedback from three schools.', 'Open'),
('hiring@banyanroute.example.com', 'Android Developer Intern', 'Software Engineering', 'Gurugram', 'Onsite', '4 Months', 'Rs. 17,000 / month', 'Kotlin, Android, REST APIs', 1, 14, 30,
 'Work on the app our drivers use to scan and deliver parcels. This position has been filled.',
 'Fix bugs in the driver app. Test the app on older phones. Ride along on one delivery route to see the app in use.', 'Closed'),
('contact@quickhirezone.example.com', 'Data Entry Intern', 'Business & Management', 'Delhi', 'Remote', '1 Month', 'Rs. 30,000 / month', 'Typing, Excel', 50, 20, 12,
 'Easy work from home. A refundable deposit is needed before you can start.',
 'Copy details from PDF files into Excel. Submit the work every day.', 'Open');

INSERT INTO internships (company_id, title, category, location, work_mode, duration, stipend, skills_required, openings, deadline, description, responsibilities, status, created_at)
SELECT c.id, n.title, n.category, n.location, n.work_mode, n.duration, n.stipend, n.skills, n.openings,
       CURDATE() + INTERVAL n.closes_in DAY, n.description, n.responsibilities, n.status, NOW() - INTERVAL n.posted_ago DAY
FROM new_internships n
JOIN companies c ON c.email = n.company_email
LEFT JOIN internships i ON i.company_id = c.id AND i.title = n.title
WHERE i.id IS NULL;

-- Applications: matched by student email, company email and internship title
CREATE TEMPORARY TABLE new_applications (
    student_email VARCHAR(150), company_email VARCHAR(150), title VARCHAR(150),
    cover_note TEXT, resume_link VARCHAR(255), status VARCHAR(10), applied_hours_ago INT
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO new_applications VALUES
('aarav@student.com', 'people@kavericare.example.com', 'Python Backend Intern', 'Most of my projects are in Node.js, but I did my database coursework in Python and enjoyed it. My uncle runs a small clinic, so I have seen how messy appointments get.', 'https://example.com/resumes/aarav-sharma', 'Pending', 90),
('aarav@student.com', 'team@gyaanshelf.example.com', 'React Developer Intern', 'I built a quiz site for my college tech fest that about 300 people used on their phones. I would like to learn how to do that properly.', 'https://example.com/resumes/aarav-sharma', 'Pending', 20),
('priya@student.com', 'hiring@banyanroute.example.com', 'Data Analyst Intern', 'I made a Power BI dashboard for our college bus routes and found two that could be merged. Your work sounds like a bigger version of that.', 'https://example.com/resumes/priya-patel', 'Accepted', 50),
('rohan@student.com', 'people@kavericare.example.com', 'Product Design Intern', 'I redesigned the hostel complaint form after interviewing 15 students about it. I would like to do that kind of work with patients.', 'https://example.com/resumes/rohan-verma', 'Pending', 70),
('sneha.iyer@student.example.com', 'people@kavericare.example.com', 'Python Backend Intern', 'I live in Chennai and can come in three days a week. I have used Python for two years, mostly for cleaning data, and want to move into backend work.', 'https://example.com/resumes/sneha-iyer', 'Accepted', 160),
('sneha.iyer@student.example.com', 'jobs@finedge.com', 'Data Science & Analytics Intern', 'My second-year project studied UPI spending habits from a survey of 200 students. I used Pandas and SQL, and I can share the notebook.', 'https://example.com/resumes/sneha-iyer', 'Pending', 130),
('sneha.iyer@student.example.com', 'hiring@banyanroute.example.com', 'Data Analyst Intern', 'I like finding out why numbers look odd. I am comfortable with SQL and Python and am learning Power BI now.', 'https://example.com/resumes/sneha-iyer', 'Rejected', 60),
('arjun.reddy@student.example.com', 'careers@cloudbridge.com', 'Backend & Database Engineering Intern', 'I wrote the library management system our department still uses, in Java and MySQL. I am ready to learn Node.js.', 'https://example.com/resumes/arjun-reddy', 'Pending', 300),
('arjun.reddy@student.example.com', 'hiring@banyanroute.example.com', 'Android Developer Intern', 'I have published one small Android app, an attendance tracker with around 500 downloads.', 'https://example.com/resumes/arjun-reddy', 'Accepted', 600),
('fatima.khan@student.example.com', 'hiring@banyanroute.example.com', 'Operations Analyst Intern', 'I spent last summer helping at my family''s transport office, so warehouses and late trucks are familiar. I am good with Excel.', 'https://example.com/resumes/fatima-khan', 'Accepted', 150),
('fatima.khan@student.example.com', 'hello@dabbastreet.example.com', 'Business Development Intern', 'I organised food stalls for our college festival and got 12 vendors to sign up. I would enjoy doing this for a real business.', '', 'Pending', 100),
('karan.mehta@student.example.com', 'jobs@urjagrid.example.com', 'IoT Cloud Intern', 'I built a small solar tracker with an Arduino for my second-year project. The cloud side is what I want to learn next.', 'https://example.com/resumes/karan-mehta', 'Pending', 200),
('karan.mehta@student.example.com', 'jobs@urjagrid.example.com', 'Dashboard Developer Intern', 'I know the electrical side well and have been learning JavaScript for six months. I would bring both to the dashboard.', 'https://example.com/resumes/karan-mehta', 'Pending', 15),
('ananya.das@student.example.com', 'people@kavericare.example.com', 'Product Design Intern', 'For a class project I designed a medicine reminder for my grandmother and tested it with her friends. Large text helped more than anything else I tried.', 'https://example.com/portfolio/ananya-das', 'Pending', 80),
('ananya.das@student.example.com', 'talent@pixelcraft.com', 'UI/UX Design Intern', 'I am only in my second year, but I have finished three Figma projects and take feedback well.', 'https://example.com/portfolio/ananya-das', 'Rejected', 400),
('joel.fernandes@student.example.com', 'team@gyaanshelf.example.com', 'React Developer Intern', 'I build websites for cafes in Goa, where the network is patchy, so I already care about small, fast pages.', 'https://example.com/resumes/joel-fernandes', 'Accepted', 30),
('joel.fernandes@student.example.com', 'hr@techspark.com', 'Frontend Web Design Intern', 'I have made four small business websites with plain HTML, CSS and JavaScript. Happy to walk you through any of them.', 'https://example.com/resumes/joel-fernandes', 'Pending', 260),
('joel.fernandes@student.example.com', 'jobs@urjagrid.example.com', 'Dashboard Developer Intern', 'My house has rooftop solar and the app that came with it is hard to read. I have ideas.', 'https://example.com/resumes/joel-fernandes', 'Pending', 10),
('meera.nambiar@student.example.com', 'careers@fortnest.example.com', 'Security Testing Intern', 'I run the security club at my college and we practise on legal training sites every weekend. I use Linux every day.', 'https://example.com/resumes/meera-nambiar', 'Accepted', 75),
('meera.nambiar@student.example.com', 'careers@fortnest.example.com', 'Security Operations Intern', 'I am also interested in the monitoring side. I have used Wireshark in our networking lab and like patient, careful work.', 'https://example.com/resumes/meera-nambiar', 'Pending', 74),
('harpreet.singh@student.example.com', 'hello@dabbastreet.example.com', 'Business Development Intern', 'I sold advertising space for our college magazine and doubled what we raised the year before. I can start next week.', 'https://example.com/resumes/harpreet-singh', 'Accepted', 110),
('harpreet.singh@student.example.com', 'hiring@banyanroute.example.com', 'Operations Analyst Intern', 'My MBA project was on delivery delays for a local courier company. I would like to see the problem from the inside.', 'https://example.com/resumes/harpreet-singh', 'Pending', 140),
('tanvi.joshi@student.example.com', 'hello@dabbastreet.example.com', 'Social Media Intern', 'I run a food page about cheap lunches in Pune with 4,000 followers. Noisy kitchens are fine by me.', 'https://example.com/portfolio/tanvi-joshi', 'Pending', 95),
('tanvi.joshi@student.example.com', 'team@gyaanshelf.example.com', 'Hindi Content Writing Intern', 'I write for our college paper in Hindi and tutor two class 9 students, so I know where they get stuck.', 'https://example.com/portfolio/tanvi-joshi', 'Pending', 48);

INSERT IGNORE INTO applications (internship_id, student_id, cover_note, resume_link, status, applied_at)
SELECT i.id, s.id, n.cover_note, n.resume_link, n.status, NOW() - INTERVAL n.applied_hours_ago HOUR
FROM new_applications n
JOIN students s ON s.email = n.student_email
JOIN companies c ON c.email = n.company_email
JOIN internships i ON i.company_id = c.id AND i.title = n.title;

-- Contact messages
CREATE TEMPORARY TABLE new_messages (
    name VARCHAR(120), email VARCHAR(150), subject VARCHAR(180), message TEXT, status VARCHAR(10), sent_hours_ago INT
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO new_messages VALUES
('Joel Fernandes', 'joel.fernandes@student.example.com', 'Can I edit my application?', 'I sent an application with an old resume link. Is there a way to change it, or should I write to the company?', 'New', 9),
('Ritu Saxena', 'ritu.saxena@example.com', 'A listing asked me for money', 'Quick Hire Zone asked for a Rs. 2,000 deposit before I could start. That does not seem right. Please check.', 'Read', 270),
('Prof. S. Banerjee', 'placements@hooghlydesign.example.com', 'Sharing listings with our students', 'I look after placements at our design school. May I print your design internships for our notice board?', 'New', 52),
('Manoj Pillai', 'manoj.pillai@example.com', 'Internships in Kochi', 'Do you have any companies in Kochi? I could only find one search result nearby and it was remote.', 'New', 28),
('Fatima Khan', 'fatima.khan@student.example.com', 'Thank you', 'I got the internship at Banyan Route Logistics. The site was easy to use, thank you.', 'Read', 120);

INSERT INTO contact_messages (name, email, subject, message, status, created_at)
SELECT n.name, n.email, n.subject, n.message, n.status, NOW() - INTERVAL n.sent_hours_ago HOUR
FROM new_messages n
LEFT JOIN contact_messages m ON m.email = n.email AND m.subject = n.subject
WHERE m.id IS NULL;

DROP TEMPORARY TABLE new_internships, new_applications, new_messages;
COMMIT;
