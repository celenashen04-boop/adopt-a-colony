-- Optional: a few sample nests so the shared map isn't empty on day one.
-- Run after schema.sql. Nobody owns these, so anyone can adopt them.
insert into public.nests (name, lat, lng, place, species, status, guardian_id, created_by)
values
  ('Glade',             37.8716, -122.2563, 'Faculty Glade',     'winter_ant',        'unadopted', null, null),
  ('Rose Steps',        37.8859, -122.2637, 'Rose Garden',       'field_ant',         'unadopted', null, null),
  ('Ohlone',            37.8731, -122.2781, 'Ohlone Park',       'odorous_house_ant', 'unadopted', null, null),
  ('Shattuck sighting', 37.8697, -122.2682, 'Downtown planters', 'argentine_ant',     'invasive',  null, null);
