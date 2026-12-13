-- Replace the built-in artwork only where the Bright Future project still uses it.
WITH matched AS (
  SELECT entry.fullkey || '.image' AS image_path
  FROM content, json_each(content.value) AS entry
  WHERE content.key = 'portfolio'
    AND json_extract(content.value, entry.fullkey || '.caseStudySlug') = 'bright-future-consultant-bfc-bms'
    AND json_extract(content.value, entry.fullkey || '.image') = '/images/bms/bfc-dashboard.svg'
)
UPDATE content
SET value = json_set(value, (SELECT image_path FROM matched), '/images/bms/bfc-public-home.jpg')
WHERE key = 'portfolio' AND EXISTS (SELECT 1 FROM matched);

WITH matched AS (
  SELECT entry.fullkey || '.dashboard_image' AS image_path
  FROM content, json_each(content.value) AS entry
  WHERE content.key = 'caseStudies'
    AND json_extract(content.value, entry.fullkey || '.slug') = 'bright-future-consultant-bfc-bms'
    AND json_extract(content.value, entry.fullkey || '.dashboard_image') = '/images/bms/bfc-dashboard.svg'
)
UPDATE content
SET value = json_set(value, (SELECT image_path FROM matched), '/images/bms/bfc-public-workspace.jpg')
WHERE key = 'caseStudies' AND EXISTS (SELECT 1 FROM matched);
