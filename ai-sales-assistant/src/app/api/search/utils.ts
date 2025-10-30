export const parseFilters = (query) => {
    const lower = query.toLowerCase();
  
    // --- gender ---
    // use regex to avoid "men" matching "women"
    let gender = null;
    if (/\bmens?\b|\bmen's\b/.test(lower)) {
      gender = "mens";
    }
    if (/\bwomens?\b|\bwomen's\b|\bfemale\b|\bwoman\b/.test(lower)) {
      gender = "womens";
    }
  
    // --- colors ---
    // we COULD allow multiple, but for now let's grab first match
    const colorVocab = [
      "black","white","blue","navy","grey","gray","green",
      "cream","beige","brown","red"
    ];
  
    let color = null;
    for (const c of colorVocab) {
      const regex = new RegExp(`\\b${c}\\b`);
      if (regex.test(lower)) {
        color = c;
        break;
      }
    }
  
    let maxPrice = null;
    const priceMatch = lower.match(/(?:under|below|less than|under £|below £|less than £)\s*£?(\d+)/);
    if (priceMatch && priceMatch[1]) {
      maxPrice = Number(priceMatch[1]);
    }
  
    // --- categories ---
    // Map lots of natural-language words to your canonical category strings
    const categorySynonyms = {
      // canonical : [synonyms/phrases the user might type]
      "jackets": ["jacket", "jackets", "puffer", "bomber", "coat", "parka"],
      "jeans":  ["jeans", "cargo jean", "baggy jean"],
      "trousers": ["trouser", "trousers", "cargo", "cargos", "chinos", "pants"],
      "t-shirts-tops": ["t shirt", "t-shirt", "tee", "tees", "tee shirt", "t shirts"],
      "footwear": ["shoe", "shoes", "sneaker", "sneakers", "trainer", "trainers", "boot", "boots", "loafer", "loafers"],
    };
  
    const categoriesFound = new Set();
  
    for (const [canonical, synList] of Object.entries(categorySynonyms)) {
      for (const syn of synList) {
        // escape regex special chars in syn
        const escaped = syn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        // word boundary-ish match. For multi-word phrases ("t shirt") we don't use \b inside,
        // but this is good enough for now.
        const regex = new RegExp(`\\b${escaped}\\b`);
        if (regex.test(lower)) {
          categoriesFound.add(canonical);
          break; // no need to keep checking other synonyms of this canonical term
        }
      }
    }
  
    // convert Set -> Array
    const categories = Array.from(categoriesFound);
  
    console.log('Categories found after extraction: ', categories);
  
    return {
      gender,
      color,
      maxPrice,
      categories,
    };
  }