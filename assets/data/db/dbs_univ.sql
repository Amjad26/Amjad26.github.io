CREATE TABLE Students (StudentID INT PRIMARY KEY, Name VARCHAR(50), Dept VARCHAR(10), City VARCHAR(30));
CREATE TABLE Courses (CourseID VARCHAR(10) PRIMARY KEY, Title VARCHAR(50), CreditHours INT);
CREATE TABLE Enrollments (StudentID INT REFERENCES Students(StudentID), CourseID VARCHAR(10) REFERENCES Courses(CourseID), Marks INT, PRIMARY KEY (StudentID, CourseID));
INSERT INTO Students VALUES (1, 'Ali Raza', 'CS', 'Lahore'), (2, 'Sara Khan', 'SE', 'Karachi'), (3, 'Ahmed Hassan', 'CS', 'Lahore'), (4, 'Hina Malik', 'IT', 'Islamabad'), (5, 'Usman Tariq', 'CS', 'Multan'), (6, 'Nimra Aslam', 'SE', 'Lahore');
INSERT INTO Courses VALUES ('CS-301', 'Database Systems', 4), ('CS-201', 'OOP', 3), ('CS-220', 'Data Structures', 4), ('CS-330', 'HCI', 3);
INSERT INTO Enrollments VALUES (1, 'CS-301', 78), (1, 'CS-201', 85), (2, 'CS-301', 91), (2, 'CS-330', 88), (3, 'CS-201', 62), (3, 'CS-220', 70), (4, 'CS-301', 84), (5, 'CS-220', 55), (5, 'CS-301', 67), (6, 'CS-301', 95), (6, 'CS-330', 90);
