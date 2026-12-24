-- ============================================================================
-- Online Internship Listing and Application Portal
-- Database Schema & Sample Data
-- Database Name: internship_portal
-- Compatible with MySQL 8+ and MariaDB
-- ============================================================================

CREATE DATABASE IF NOT EXISTS internship_portal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE internship_portal;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS internships;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS companies;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS contact_messages;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Admins Table
-- ----------------------------------------------------------------------------
CREATE TABLE admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. Students Table
-- ----------------------------------------------------------------------------
CREATE TABLE students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    college VARCHAR(150) NOT NULL,
    degree VARCHAR(100) NOT NULL,
    graduation_year INT NOT NULL,
    skills VARCHAR(255) NOT NULL DEFAULT '',
    status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. Companies Table
-- ----------------------------------------------------------------------------
CREATE TABLE companies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    company_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    industry VARCHAR(100) NOT NULL,
    location VARCHAR(120) NOT NULL,
    website VARCHAR(200) NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. Internships Table
-- ----------------------------------------------------------------------------
CREATE TABLE internships (
    id INT AUTO_INCREMENT PRIMARY KEY,
    company_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL,
    location VARCHAR(120) NOT NULL,
    work_mode ENUM('Onsite', 'Remote', 'Hybrid') NOT NULL DEFAULT 'Onsite',
    duration VARCHAR(60) NOT NULL,
    stipend VARCHAR(60) NOT NULL,
    skills_required VARCHAR(255) NOT NULL,
    openings INT NOT NULL DEFAULT 1,
    deadline DATE NOT NULL,
    description TEXT NOT NULL,
    responsibilities TEXT NOT NULL,
    status ENUM('Open', 'Closed') NOT NULL DEFAULT 'Open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_internships_company
        FOREIGN KEY (company_id) REFERENCES companies(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. Applications Table
-- ----------------------------------------------------------------------------
CREATE TABLE applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    internship_id INT NOT NULL,
    student_id INT NOT NULL,
    cover_note TEXT NOT NULL,
    resume_link VARCHAR(255) NOT NULL DEFAULT '',
    resume_file VARCHAR(255) NOT NULL DEFAULT '',
    status ENUM('Pending', 'Accepted', 'Rejected') NOT NULL DEFAULT 'Pending',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_student_internship (internship_id, student_id),
    CONSTRAINT fk_applications_internship
        FOREIGN KEY (internship_id) REFERENCES internships(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_applications_student
        FOREIGN KEY (student_id) REFERENCES students(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. Contact Messages Table (for Contact Us form)
-- ----------------------------------------------------------------------------
CREATE TABLE contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL,
    subject VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    status ENUM('New', 'Read') NOT NULL DEFAULT 'New',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================================
-- Sample Data
-- Passwords (bcrypt, compatible with Node.js bcryptjs):
--   Admin:   admin@internportal.com   / admin123
--   Student: aarav@student.com      / student123
--   Company: hr@techspark.com       / company123
-- ============================================================================

INSERT INTO admins (id, name, email, password) VALUES
(1, 'Portal Administrator', 'admin@internportal.com', '$2b$10$5PjKXtjA.hl7R/8mqGGVpuXWjs4hBIVxeRCJMQ6wAe27t81Vl5wS6');

INSERT INTO students (id, full_name, email, password, phone, college, degree, graduation_year, skills) VALUES
(1, 'Aarav Sharma', 'aarav@student.com', '$2b$10$k1D0c67q1/4C10C5fySgX.yQDMIpfYnJxtOa2dTPXnhTv/vzf47da', '9876543210', 'National Institute of Technology', 'B.Tech Computer Science', 2027, 'HTML, CSS, JavaScript, Node.js, MySQL'),
(2, 'Priya Patel', 'priya@student.com', '$2b$10$k1D0c67q1/4C10C5fySgX.yQDMIpfYnJxtOa2dTPXnhTv/vzf47da', '9823456789', 'City Engineering College', 'BCA', 2027, 'JavaScript, SQL, Data Analysis, Excel, Power BI'),
(3, 'Rohan Verma', 'rohan@student.com', '$2b$10$k1D0c67q1/4C10C5fySgX.yQDMIpfYnJxtOa2dTPXnhTv/vzf47da', '9765432109', 'State University of Technology', 'MCA', 2028, 'UI Design, Figma, HTML, CSS, JavaScript');

INSERT INTO companies (id, company_name, email, password, phone, industry, location, website, description, status) VALUES
(1, 'TechSpark Solutions', 'hr@techspark.com', '$2b$10$gaW.mchsMAYbelz3cg3n..1.wofnjtHolOKQP53YRyvJDXnY4mkqq', '0114567890', 'Information Technology', 'Bengaluru', 'https://techspark.example.com', 'TechSpark Solutions builds modern web platforms, enterprise dashboards, and cloud-backed SaaS products for growing businesses.', 'active'),
(2, 'CloudBridge Labs', 'careers@cloudbridge.com', '$2b$10$gaW.mchsMAYbelz3cg3n..1.wofnjtHolOKQP53YRyvJDXnY4mkqq', '0223456789', 'Software & Cloud', 'Pune', 'https://cloudbridge.example.com', 'CloudBridge Labs specializes in scalable backend APIs, database engineering, and DevOps automation for digital teams.', 'active'),
(3, 'PixelCraft Studio', 'talent@pixelcraft.com', '$2b$10$gaW.mchsMAYbelz3cg3n..1.wofnjtHolOKQP53YRyvJDXnY4mkqq', '0409876543', 'Design & Digital Media', 'Hyderabad', 'https://pixelcraft.example.com', 'PixelCraft Studio crafts intuitive user experiences, responsive web interfaces, and brand systems for consumer apps.', 'active'),
(4, 'FinEdge Analytics', 'jobs@finedge.com', '$2b$10$gaW.mchsMAYbelz3cg3n..1.wofnjtHolOKQP53YRyvJDXnY4mkqq', '0802345678', 'FinTech & Analytics', 'Mumbai', 'https://finedge.example.com', 'FinEdge Analytics turns financial and operational datasets into clear business intelligence dashboards and forecasting models.', 'active');

INSERT INTO internships (id, company_id, title, category, location, work_mode, duration, stipend, skills_required, openings, deadline, description, responsibilities, status) VALUES
(1, 1, 'Full Stack Node.js Web Developer Intern', 'Web Development', 'Bengaluru', 'Hybrid', '3 Months', 'Rs. 12,000 / month', 'HTML, CSS, JavaScript, Node.js, MySQL', 3, '2027-06-30',
'Join our core web engineering team to build dynamic client portals and internal management modules using Node.js and MySQL.',
'Develop responsive frontend forms using HTML and CSS. Write secure Node.js API endpoints with prepared MySQL queries. Participate in code reviews and bug fixes.', 'Open'),

(2, 1, 'Frontend Web Design Intern', 'Web Development', 'Bengaluru', 'Remote', '2 Months', 'Rs. 8,000 / month', 'HTML5, CSS3, Responsive Design, JavaScript', 2, '2027-06-15',
'Work closely with our product team to create clean, accessible, mobile-friendly user interfaces for web applications.',
'Convert wireframes into responsive HTML/CSS pages. Implement client-side form validation in JavaScript. Test cross-browser layout consistency.', 'Open'),

(3, 2, 'Backend & Database Engineering Intern', 'Software Engineering', 'Pune', 'Onsite', '6 Months', 'Rs. 15,000 / month', 'Node.js, MySQL, SQL Optimization, REST APIs', 2, '2027-07-15',
'Gain hands-on experience designing normalized relational schemas, writing optimized SQL queries, and securing backend workflows.',
'Design and maintain MySQL database tables and relationships. Build secure Node.js backend services. Document API endpoints and test data integrity.', 'Open'),

(4, 2, 'Cloud & DevOps Support Intern', 'Cloud & DevOps', 'Pune', 'Hybrid', '3 Months', 'Rs. 14,000 / month', 'Linux, Apache, Git, SQL, Networking Basics', 1, '2027-06-20',
'Learn server deployment, local staging environment setup, and application monitoring alongside senior systems engineers.',
'Configure Node.js services and development environments. Automate routine backup scripts. Assist with deployment checklists and troubleshooting.', 'Open'),

(5, 3, 'UI/UX Design Intern', 'UI/UX Design', 'Hyderabad', 'Remote', '3 Months', 'Rs. 10,000 / month', 'Figma, Wireframing, HTML, CSS, Prototyping', 2, '2027-07-01',
'Collaborate with designers and developers to craft user journeys, clean visual hierarchies, and interactive prototypes.',
'Create wireframes and clickable prototypes for web portals. Conduct usability checks on forms and dashboards. Maintain consistent typography and spacing guidelines.', 'Open'),

(6, 3, 'Digital Marketing & Content Intern', 'Digital Marketing', 'Hyderabad', 'Remote', '2 Months', 'Rs. 7,500 / month', 'SEO, Content Writing, Social Media, Analytics', 2, '2027-05-30',
'Help grow our digital footprint through engaging campaign copy, SEO audits, and monthly traffic performance reports.',
'Draft blog posts and landing page copy. Assist with keyword research and on-page SEO. Track engagement metrics and prepare weekly summaries.', 'Open'),

(7, 4, 'Data Science & Analytics Intern', 'Data Science', 'Mumbai', 'Onsite', '4 Months', 'Rs. 15,000 / month', 'SQL, Python, Excel, Data Visualization, Statistics', 2, '2027-07-10',
'Analyze real-world transaction and customer retention datasets to uncover trends and build visual summary reports.',
'Clean and query large relational datasets using SQL. Build clear charts and summary tables for stakeholders. Validate reporting accuracy.', 'Open'),

(8, 4, 'Quality Assurance & Testing Intern', 'Software Engineering', 'Mumbai', 'Hybrid', '3 Months', 'Rs. 9,000 / month', 'Manual Testing, SQL, Bug Reporting, Web Browsers', 2, '2027-06-25',
'Ensure our web portals work reliably across devices by writing structured test cases and verifying fixes before release.',
'Execute functional and form validation test plans. Log reproducible bug reports with clear steps. Verify database updates and session flows.', 'Open');

INSERT INTO applications (id, internship_id, student_id, cover_note, resume_link, resume_file, status) VALUES
(1, 1, 1, 'I have built academic web projects using Node.js, MySQL, HTML, and CSS and would love to contribute to TechSpark Solutions while learning industry best practices.', 'https://github.com/aarav-sharma/node-projects', '', 'Accepted'),
(2, 3, 1, 'Strong foundation in relational database design, foreign keys, and prepared SQL statements with Node.js. Excited to join CloudBridge Labs for 6 months.', 'https://github.com/aarav-sharma/db-portfolio', '', 'Pending'),
(3, 7, 2, 'I have hands-on coursework in SQL querying, Excel modeling, and data visualization and am eager to apply my analytical skills at FinEdge Analytics.', 'https://linkedin.com/in/priya-patel-data', '', 'Pending'),
(4, 5, 3, 'Passionate about clean user interfaces and accessible responsive layouts using HTML, CSS, and Figma. Looking forward to collaborating with PixelCraft Studio.', 'https://behance.net/rohan-verma-ui', '', 'Accepted'),
(5, 2, 3, 'Interested in applying responsive CSS grid and vanilla JavaScript validation skills to your frontend web projects.', 'https://behance.net/rohan-verma-ui', '', 'Rejected');

INSERT INTO contact_messages (id, name, email, subject, message, status) VALUES
(1, 'Neha Kulkarni', 'neha.k@college.edu', 'Campus Placement Partnership', 'Hello, our university placement cell would like to onboard our final-year students onto InternPortal.', 'New'),
(2, 'Vikram Nair', 'vikram@startuplabs.in', 'Company Verification Query', 'We registered our company profile today and wanted to confirm how quickly internship listings appear.', 'Read');
