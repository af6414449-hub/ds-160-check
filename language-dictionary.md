# Language names

The bundled dictionary contains English names from the ISO 639-3 Name Index
published by the Government of Canada, including inverted names. Common aliases
are maintained in `language-checks.js`. It is used for local matching only.
Unknown names are left unclassified.

Source: [Language names and codes](https://open.canada.ca/data/en/dataset/f5933709-4775-4ea0-ade7-499faa29b7ed).
The dataset is available under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

To regenerate, download the dataset's Name Index JSON and run
`python build-language-dictionary.py path/to/iso-639-3_name_index.json`.
