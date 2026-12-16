// Lab 12 graded tasks: 2,000 movies (50,000 scaled down for the browser shell)
const genres = ["Drama", "Comedy", "Action", "Thriller", "Romance", "Sci-Fi", "Animation"];
const titleWords = ["Silent", "River", "Night", "Empire", "Lost", "Garden", "Storm", "Last", "City", "Dream"];
const plotWords = ["family", "journey", "war", "love", "mystery", "space", "friendship", "revenge", "school", "island"];
const actors = ["Ali", "Sana", "Bilal", "Mahira", "Fawad", "Ayeza", "Humayun", "Saba"];
const movies = [];
for (let i = 1; i <= 2000; i++) {
  movies.push({
    movie_id: i,
    title: titleWords[i % 10] + " " + titleWords[(i * 3) % 10] + " " + i,
    genres: [genres[i % 7], genres[(i * 2 + 1) % 7]],
    year: 1980 + (i % 45),
    rating: (((i * 37) % 91) + 10) / 10,               // 1.0 to 10.0
    cast: [actors[i % 8], actors[(i * 5) % 8]],
    plot: "A story of " + plotWords[i % 10] + " and " + plotWords[(i * 7) % 10] + " in " + titleWords[(i * 3) % 10].toLowerCase()
  });
}
const res = db.movies.insertMany(movies)
function stats(cursor) {
  const s = cursor.explain("executionStats").executionStats;
  return { nReturned: s.nReturned, keysExamined: s.totalKeysExamined,
           docsExamined: s.totalDocsExamined, timeMs: s.executionTimeMillis };
}
