-- Optional perfume images. Only fill these for images we have the right to use
-- (own photos, or a license that permits reuse). Blank = the abstract SVG bottle is shown.
alter table public.perfumes
  add column image_url     text,
  add column image_credit  text,
  add column image_license text;

-- Images must be local files (/perfumes/...) or https URLs, and a license must be recorded.
alter table public.perfumes add constraint image_url_shape
  check (image_url is null or image_url ~ '^(/perfumes/[a-z0-9-]+\.(webp|png|jpg|jpeg)|https://.+)$');
alter table public.perfumes add constraint image_needs_license
  check (image_url is null or coalesce(image_license, '') <> '');
