ALTER TABLE service_request
  ADD COLUMN latitude DOUBLE PRECISION,
  ADD COLUMN longitude DOUBLE PRECISION,
  ADD CONSTRAINT service_request_coordinate_pair_check
    CHECK ((latitude IS NULL) = (longitude IS NULL)),
  ADD CONSTRAINT service_request_latitude_range_check
    CHECK (latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT service_request_longitude_range_check
    CHECK (longitude BETWEEN -180 AND 180);