# Granada — scientific series export coverage

Unknown profile time and log subiteration were converted by Number(null/blank/false) to zero. Preserve missing as null (CSV profile time blank), while actual zero remains valid. Exported finite data retain original sample indices; additive coverage metadata records invalid pairs and unpaired source values, and the existing UI reports omitted samples. No source case data modified. 39 direct V8 runtime assertions and source/test syntax pass, including reproduction of old null-to-zero defect. Actual repository Node/Windows QA pending.
