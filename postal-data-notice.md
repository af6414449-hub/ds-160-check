# Postal code patterns

Country-level patterns are derived from [Google libaddressinput](https://github.com/google/libaddressinput) via [postal-code-checker 2.4.0](https://github.com/sashiksu/postal-code-checker). The data is provided under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Only non-generic patterns were retained. The data was converted to JavaScript regular-expression strings. Countries without a reliable pattern are not checked.

# Postal city data

The bundled country files are derived from the [GeoNames postal code download](https://www.geonames.org/export/zip/), licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). GeoNames and its contributors provide the data without a guarantee of accuracy or completeness.

The data was reduced to postal codes, place names and administrative names, grouped by country, and gzip-compressed. Some countries and postal codes are absent or have partial coverage. Canada contains only postal-code prefixes. A missing record does not produce a warning.

To rebuild, download `allCountries.zip` from the linked page and run `python build-postal-data.py path/to/allCountries.zip` from this directory.

The separate Georgian examples in `postal-supplements.js` use the [Georgian Post service-center list](https://www.georgianpost.ge/storage/assets/list%20of%20SC%20for%20LP.pdf) and the [UPU Georgia addressing sheet](https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/geoEn.pdf). The Dighomi locality is also listed by [Maleo](https://maleo.ge/?attr=list&language=en&module=scenter). These examples do not cover all Georgian postal codes.
