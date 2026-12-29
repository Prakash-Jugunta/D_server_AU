ALTER TABLE movie_recommendations ADD COLUMN image_url VARCHAR(512);
ALTER TABLE movie_recommendations ADD COLUMN source_url VARCHAR(512);
ALTER TABLE movie_recommendations ADD COLUMN release_year INTEGER;
ALTER TABLE movie_recommendations ADD COLUMN media_type VARCHAR(20);

UPDATE movie_recommendations
SET image_url = poster_url
WHERE image_url IS NULL AND poster_url IS NOT NULL;

ALTER TABLE game_recommendations ADD COLUMN image_url VARCHAR(512);
ALTER TABLE game_recommendations ADD COLUMN source_url VARCHAR(512);
ALTER TABLE game_recommendations ADD COLUMN release_year INTEGER;
