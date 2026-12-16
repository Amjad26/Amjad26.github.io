-- Players table used in the Mobile Application Development labs (sqflite lab).
-- Goals are the players' goals at the 2022 FIFA World Cup.
CREATE TABLE players(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  team TEXT,
  goals INTEGER
);
INSERT INTO players(name, team, goals) VALUES ('Lionel Messi', 'Argentina', 7);
INSERT INTO players(name, team, goals) VALUES ('Kylian Mbappe', 'France', 8);
INSERT INTO players(name, team, goals) VALUES ('Julian Alvarez', 'Argentina', 4);
INSERT INTO players(name, team, goals) VALUES ('Olivier Giroud', 'France', 4);
INSERT INTO players(name, team, goals) VALUES ('Bukayo Saka', 'England', 3);
INSERT INTO players(name, team, goals) VALUES ('Cody Gakpo', 'Netherlands', 3);
