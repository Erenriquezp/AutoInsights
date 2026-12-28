// What the ETL reports about itself. The API serves only its result, so these are written here;
// they change only when the ETL runs on another version of the dataset (docs/data-model.md).

/** Rows read from the source file, before cleaning. */
export const RAW_LISTINGS = 426_880;

/** Rows left after cleaning. */
export const CLEAN_LISTINGS = 354_649;

/** The tables it publishes, as the API and the generated SQL name them. */
export const GOLD_TABLES = [
  'top_brands',
  'market_stats',
  'geo_distribution',
  'price_histogram',
  'mileage_points',
  'condition_distribution',
  'prices_by_model_year',
  'price_volume_by_year',
];
