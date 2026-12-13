-- Labs 6, 7 and 18: students and advisors, suppliers and parts, departments and faculty (original sample data)
CREATE TABLE ADVISORS (ADVNUM CHAR(2) PRIMARY KEY, ADVNAME VARCHAR2(15), ADVOFFICE CHAR(7));
INSERT INTO ADVISORS VALUES ('91','Rehman','3550901');
INSERT INTO ADVISORS VALUES ('92','Aslam','3550902');
INSERT INTO ADVISORS VALUES ('93','Butt','3550903');
CREATE TABLE STUDENTS (SNUM CHAR(3) PRIMARY KEY, SNAME VARCHAR2(6), STANDING VARCHAR2(10), MAJOR VARCHAR2(8), GPA NUMBER(3,2), ADVNUM CHAR(2) REFERENCES ADVISORS(ADVNUM));
INSERT INTO STUDENTS VALUES ('101','Ali','Junior','IS',3.5,'91');
INSERT INTO STUDENTS VALUES ('102','Benish','Senior','MKT',3.2,'93');
INSERT INTO STUDENTS VALUES ('103','Fahad','Sophomore','IS',2.8,'92');
INSERT INTO STUDENTS VALUES ('104','Dua','Junior','ACC',3.1,'92');

CREATE TABLE S (SNUM CHAR(2) PRIMARY KEY, SNAME VARCHAR2(10), STATUS NUMBER(3), CITY VARCHAR2(10));
INSERT INTO S VALUES ('S1','Hamid',20,'Lahore');
INSERT INTO S VALUES ('S2','Javed',10,'Karachi');
INSERT INTO S VALUES ('S3','Kamran',30,'Karachi');
INSERT INTO S VALUES ('S4','Nadia',20,'Lahore');
INSERT INTO S VALUES ('S5','Sana',30,'Multan');
CREATE TABLE P (PNUM CHAR(2) PRIMARY KEY, PNAME VARCHAR2(10), COLOR VARCHAR2(6), WEIGHT NUMBER(3), CITY VARCHAR2(10));
INSERT INTO P VALUES ('P1','Nut','Red',12,'Lahore');
INSERT INTO P VALUES ('P2','Bolt','Green',17,'Karachi');
INSERT INTO P VALUES ('P3','Screw','Blue',17,'Quetta');
INSERT INTO P VALUES ('P4','Screw','Red',14,'Lahore');
INSERT INTO P VALUES ('P5','Cam','Blue',12,'Karachi');
INSERT INTO P VALUES ('P6','Cog','Red',19,'Lahore');
CREATE TABLE SP (SNUM CHAR(2) REFERENCES S(SNUM), PNUM CHAR(2) REFERENCES P(PNUM), QTY NUMBER(4), PRIMARY KEY (SNUM, PNUM));
INSERT INTO SP VALUES ('S1','P1',300);
INSERT INTO SP VALUES ('S1','P2',200);
INSERT INTO SP VALUES ('S1','P3',400);
INSERT INTO SP VALUES ('S1','P4',200);
INSERT INTO SP VALUES ('S1','P5',100);
INSERT INTO SP VALUES ('S1','P6',100);
INSERT INTO SP VALUES ('S2','P1',300);
INSERT INTO SP VALUES ('S2','P2',400);
INSERT INTO SP VALUES ('S3','P2',200);
INSERT INTO SP VALUES ('S4','P2',200);
INSERT INTO SP VALUES ('S4','P4',300);
INSERT INTO SP VALUES ('S4','P5',400);

CREATE TABLE FACULTY (FID CHAR(3) PRIMARY KEY, FNAME VARCHAR2(10), DCODE CHAR(3));
INSERT INTO FACULTY VALUES ('023','Rehman','IS');
INSERT INTO FACULTY VALUES ('029','Aslam','MKT');
INSERT INTO FACULTY VALUES ('035','Saeed','FIN');
INSERT INTO FACULTY VALUES ('044','Gill','MGT');
INSERT INTO FACULTY VALUES ('047','Javed','MGT');
INSERT INTO FACULTY VALUES ('067','Khokhar','MGT');
INSERT INTO FACULTY VALUES ('087','Siddiqui','IS');
CREATE TABLE DEPARTMENT (DCODE CHAR(3) PRIMARY KEY, DNAME VARCHAR2(20), FID CHAR(3) REFERENCES FACULTY(FID));
INSERT INTO DEPARTMENT VALUES ('FIN','Finance','035');
INSERT INTO DEPARTMENT VALUES ('MKT','Marketing','029');
INSERT INTO DEPARTMENT VALUES ('MGT','Management','047');
INSERT INTO DEPARTMENT VALUES ('IS','Information Systems','087');
CREATE TABLE COURSE (DCODE CHAR(3) REFERENCES DEPARTMENT(DCODE), CNUM CHAR(3), TITLE VARCHAR2(20), FID CHAR(3) REFERENCES FACULTY(FID), PRIMARY KEY (DCODE, CNUM));
INSERT INTO COURSE VALUES ('IS','380','Database','047');
INSERT INTO COURSE VALUES ('IS','480','Advanced Database','087');
INSERT INTO COURSE VALUES ('IS','485','Systems Analysis','023');
INSERT INTO COURSE VALUES ('MGT','380','Human Resource','067');
INSERT INTO COURSE VALUES ('FIN','380','Financial Analysis','035');
INSERT INTO COURSE VALUES ('MGT','480','Management Concepts','044');

-- Oracle helpers: the DUAL table and the data dictionary views USER_TABLES, USER_TAB_COLUMNS, USER_CONSTRAINTS, USER_CONS_COLUMNS
CREATE TABLE DUAL (DUMMY CHAR(1));
INSERT INTO DUAL VALUES ('X');
CREATE VIEW USER_TABLES AS
  SELECT upper(name) AS TABLE_NAME FROM sqlite_master
  WHERE type = 'table' AND name NOT LIKE 'sqlite%' AND name <> 'DUAL';
CREATE VIEW USER_TAB_COLUMNS AS
  SELECT upper(m.name) AS TABLE_NAME, upper(c.name) AS COLUMN_NAME,
         CASE WHEN instr(c.type, '(') > 0 THEN upper(substr(c.type, 1, instr(c.type, '(') - 1)) ELSE upper(c.type) END AS DATA_TYPE,
         CASE WHEN c."notnull" = 1 OR c.pk > 0 THEN 'N' ELSE 'Y' END AS NULLABLE, c.cid + 1 AS COLUMN_ID
  FROM sqlite_master m, pragma_table_info(m.name) c
  WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite%' AND m.name <> 'DUAL';
CREATE VIEW USER_CONSTRAINTS AS
  SELECT 'LAB' AS OWNER, 'PK_' || upper(m.name) AS CONSTRAINT_NAME, 'P' AS CONSTRAINT_TYPE, upper(m.name) AS TABLE_NAME, NULL AS R_OWNER, NULL AS R_CONSTRAINT_NAME
  FROM sqlite_master m WHERE m.type = 'table' AND EXISTS (SELECT 1 FROM pragma_table_info(m.name) c WHERE c.pk > 0)
  UNION ALL
  SELECT DISTINCT 'LAB', 'FK_' || upper(m.name) || '_' || f.id, 'R', upper(m.name), 'LAB', 'PK_' || upper(f."table")
  FROM sqlite_master m, pragma_foreign_key_list(m.name) f WHERE m.type = 'table'
  UNION ALL
  SELECT 'LAB', 'NN_' || upper(m.name) || '_' || upper(c.name), 'C', upper(m.name), NULL, NULL
  FROM sqlite_master m, pragma_table_info(m.name) c WHERE m.type = 'table' AND c."notnull" = 1 AND c.pk = 0;
CREATE VIEW USER_CONS_COLUMNS AS
  SELECT 'LAB' AS OWNER, 'PK_' || upper(m.name) AS CONSTRAINT_NAME, upper(m.name) AS TABLE_NAME, upper(c.name) AS COLUMN_NAME, c.pk AS POSITION
  FROM sqlite_master m, pragma_table_info(m.name) c WHERE m.type = 'table' AND c.pk > 0
  UNION ALL
  SELECT 'LAB', 'FK_' || upper(m.name) || '_' || f.id, upper(m.name), upper(f."from"), f.seq + 1
  FROM sqlite_master m, pragma_foreign_key_list(m.name) f WHERE m.type = 'table';
