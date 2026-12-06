#!/usr/bin/env python3
"""Build data/recipes.json from USDA per-100 g values in data/foods.json.

Ingredient macros are never typed by hand. Each line names a FoodData Central
id and a gram weight; this script multiplies the published per-100 g energy
and macros. One listed recipe is one serving.
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FOODS = ROOT / "data" / "foods.json"
OUT = ROOT / "data" / "recipes.json"


def r1(n: float) -> float:
    return round(float(n) + 1e-9, 1)


def load_foods():
    rows = json.loads(FOODS.read_text())["foods"]
    return {row[0]: row for row in rows}


def ing(foods, fid, grams, name, amount):
    row = foods[fid]
    scale = grams / 100.0
    kcal = r1(row[2] * scale)
    protein = r1(row[3] * scale)
    carbs = r1(row[4] * scale)
    fat = r1(row[5] * scale)
    atwater = 4 * protein + 4 * carbs + 9 * fat
    return {
        "name": name,
        "amount": amount,
        "grams": r1(grams),
        "kcal": kcal,
        "protein": protein,
        "carbs": carbs,
        "fat": fat,
        "usdaId": fid,
        "_atwater": atwater,
        "_usda": row[1],
    }


def recipe(foods, rid, name, meals, tags, summary, minutes, steps, lines):
    ingredients = [ing(foods, *line) for line in lines]
    totals = {
        "kcal": r1(sum(i["kcal"] for i in ingredients)),
        "protein": r1(sum(i["protein"] for i in ingredients)),
        "carbs": r1(sum(i["carbs"] for i in ingredients)),
        "fat": r1(sum(i["fat"] for i in ingredients)),
    }
    atwater = sum(i["_atwater"] for i in ingredients)
    drift = abs(totals["kcal"] - atwater)
    if totals["kcal"] > 0 and drift > 40 and drift / totals["kcal"] > 0.3:
        print(f"WARN {rid}: kcal {totals['kcal']} vs Atwater {atwater:.0f}")
    clean = []
    for i in ingredients:
        item = {k: v for k, v in i.items() if not k.startswith("_")}
        clean.append(item)
    print(
        f"{rid:24} {totals['kcal']:6.1f} kcal  P{totals['protein']:5.1f}  C{totals['carbs']:5.1f}  F{totals['fat']:5.1f}  {name}"
    )
    return {
        "id": rid,
        "name": name,
        "meals": meals,
        "tags": tags,
        "summary": summary,
        "minutes": minutes,
        "steps": steps,
        "ingredients": clean,
        "kcal": totals["kcal"],
        "protein": totals["protein"],
        "carbs": totals["carbs"],
        "fat": totals["fat"],
        "source": "usda",
    }


def main():
    foods = load_foods()
    # (usda id, grams, kitchen name, household amount for that gram weight)
    specs = [
        (
            "greek-yogurt-berries",
            "Greek yogurt berry bowl",
            ["breakfast", "snack"],
            ["high-protein", "breakfast"],
            "Thick nonfat yogurt with berries and a little honey.",
            5,
            [
                "Spoon the yogurt into a bowl.",
                "Top with strawberries, blueberries, and honey.",
            ],
            [
                ("f330137", 200, "Nonfat Greek yogurt", "3/4 cup"),
                ("s167762", 80, "Strawberries", "1/2 cup sliced"),
                ("s171711", 40, "Blueberries", "1/4 cup"),
                ("s169640", 10, "Honey", "2 tsp"),
            ],
        ),
        (
            "veggie-egg-scramble",
            "Veggie egg scramble",
            ["breakfast"],
            ["breakfast"],
            "Two scrambled eggs with spinach and tomato.",
            10,
            [
                "Warm the oil in a nonstick pan.",
                "Add spinach and tomato just until the spinach wilts.",
                "Pour in the eggs and scramble until just set.",
            ],
            [
                ("s172187", 100, "Scrambled eggs", "2 large eggs"),
                ("s168462", 30, "Spinach", "1 cup"),
                ("s170457", 60, "Tomato", "1/2 medium"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "overnight-oats",
            "Overnight oats",
            ["breakfast"],
            ["breakfast"],
            "Oats soaked in milk with banana and peanut butter.",
            5,
            [
                "Stir oats, milk, and peanut butter in a jar.",
                "Refrigerate overnight.",
                "Top with banana in the morning.",
            ],
            [
                ("s173904", 40, "Rolled oats, dry", "1/2 cup dry"),
                ("s171267", 180, "2% milk", "3/4 cup"),
                ("s173944", 60, "Banana", "1/2 medium"),
                ("s172470", 16, "Peanut butter", "1 tbsp"),
            ],
        ),
        (
            "cottage-pineapple",
            "Cottage cheese pineapple bowl",
            ["breakfast", "snack"],
            ["high-protein", "breakfast"],
            "Low-fat cottage cheese with pineapple and a few almonds.",
            5,
            [
                "Add the cottage cheese to a bowl.",
                "Top with pineapple and almonds.",
            ],
            [
                ("s172182", 200, "Low-fat cottage cheese", "3/4 cup"),
                ("s169124", 100, "Pineapple", "2/3 cup"),
                ("s170567", 10, "Almonds", "about 8 almonds"),
            ],
        ),
        (
            "egg-white-peppers",
            "Egg-white pepper scramble",
            ["breakfast"],
            ["high-protein", "breakfast"],
            "Egg whites cooked with pepper and onion.",
            10,
            [
                "Soft-cook the pepper and onion in the oil for 2–3 minutes.",
                "Add the egg whites and scramble until set.",
            ],
            [
                ("s172183", 132, "Egg whites", "4 large whites"),
                ("s170108", 60, "Red bell pepper", "1/2 medium"),
                ("s170000", 40, "Onion", "1/4 medium"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "peanut-banana-oats",
            "Peanut butter banana oatmeal",
            ["breakfast"],
            ["breakfast"],
            "Cooked oats stirred with peanut butter and banana.",
            10,
            [
                "Heat the cooked oats.",
                "Stir in the peanut butter.",
                "Top with banana.",
            ],
            [
                ("s173905", 240, "Cooked oats", "1 cup cooked"),
                ("s172470", 16, "Peanut butter", "1 tbsp"),
                ("s173944", 90, "Banana", "3/4 medium"),
            ],
        ),
        (
            "eggs-and-toast",
            "Eggs and whole-wheat toast",
            ["breakfast"],
            ["breakfast"],
            "Scrambled eggs with a slice of whole-wheat toast.",
            10,
            [
                "Scramble the eggs in the oil.",
                "Toast the bread and serve it on the side.",
            ],
            [
                ("s172187", 100, "Scrambled eggs", "2 large eggs"),
                ("s172688", 43, "Whole-wheat bread", "1 slice"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "egg-white-oats",
            "Egg-white oats",
            ["breakfast"],
            ["high-protein", "breakfast"],
            "Cooked oats with egg whites scrambled on the side.",
            12,
            [
                "Heat the oats.",
                "Scramble the egg whites in a nonstick pan.",
                "Serve them together.",
            ],
            [
                ("s173905", 200, "Cooked oats", "3/4 cup cooked"),
                ("s172183", 132, "Egg whites", "4 large whites"),
            ],
        ),
        (
            "chicken-rice-bowl",
            "Chicken rice bowl",
            ["lunch", "dinner"],
            ["high-protein", "lunch", "dinner"],
            "Roasted chicken breast, rice, and broccoli.",
            20,
            [
                "Warm the chicken, rice, and broccoli.",
                "Toss with the oil, salt, and pepper.",
            ],
            [
                ("s171477", 140, "Roasted chicken breast", "5 oz"),
                ("s168878", 150, "Cooked white rice", "3/4 cup"),
                ("s169967", 100, "Cooked broccoli", "1 cup"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "turkey-taco-bowl",
            "Turkey taco bowl",
            ["lunch", "dinner"],
            ["high-protein", "lunch", "dinner"],
            "Lean ground turkey with beans, corn, salsa, and romaine.",
            20,
            [
                "Warm the turkey, beans, and corn.",
                "Spoon over romaine and top with salsa.",
            ],
            [
                ("s172851", 120, "Lean ground turkey, cooked", "4 oz"),
                ("s173735", 90, "Black beans", "1/2 cup"),
                ("s169999", 80, "Corn", "1/2 cup"),
                ("s174524", 50, "Salsa", "3 tbsp"),
                ("s169247", 40, "Romaine", "1 1/2 cups"),
            ],
        ),
        (
            "tuna-salad-plate",
            "Tuna salad plate",
            ["lunch"],
            ["high-protein", "lunch"],
            "Canned tuna with cucumber, tomato, romaine, and a teaspoon of oil.",
            10,
            [
                "Drain the tuna and break it up.",
                "Toss with the vegetables and oil.",
            ],
            [
                ("s171986", 112, "Tuna in water, drained", "1 can"),
                ("s168409", 80, "Cucumber", "1/2 cup"),
                ("s170457", 80, "Tomato", "1/2 medium"),
                ("s169247", 40, "Romaine", "1 1/2 cups"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "lentil-spinach-bowl",
            "Lentil spinach bowl",
            ["lunch", "dinner"],
            ["lunch", "dinner"],
            "Cooked lentils with spinach, tomato, and olive oil.",
            15,
            [
                "Warm the lentils with the tomato.",
                "Stir in the spinach until it wilts, then add the oil.",
            ],
            [
                ("s172421", 200, "Cooked lentils", "1 cup"),
                ("s168462", 40, "Spinach", "1 1/3 cups"),
                ("s170457", 80, "Tomato", "1/2 medium"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "chicken-tortilla",
            "Chicken tortilla",
            ["lunch"],
            ["high-protein", "lunch"],
            "Roasted chicken in a flour tortilla with tomato and romaine.",
            10,
            [
                "Warm the tortilla.",
                "Fill it with chicken, tomato, romaine, and a drizzle of oil.",
            ],
            [
                ("s171477", 120, "Roasted chicken breast", "4 oz"),
                ("s167535", 49, "Flour tortilla", "1 (8 inch)"),
                ("s170457", 50, "Tomato", "1/3 medium"),
                ("s169247", 20, "Romaine", "3/4 cup"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "chickpea-quinoa-bowl",
            "Chickpea quinoa bowl",
            ["lunch", "dinner"],
            ["lunch", "dinner"],
            "Chickpeas and quinoa with cucumber and red pepper.",
            15,
            [
                "Warm the chickpeas and quinoa.",
                "Fold in the cucumber, pepper, and oil.",
            ],
            [
                ("s173799", 150, "Cooked chickpeas", "3/4 cup"),
                ("s168917", 140, "Cooked quinoa", "3/4 cup"),
                ("s168409", 80, "Cucumber", "1/2 cup"),
                ("s170108", 60, "Red bell pepper", "1/2 medium"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "turkey-cheese-rollups",
            "Turkey and cheese roll-ups",
            ["lunch", "snack"],
            ["high-protein", "lunch", "snack"],
            "Deli turkey rolled with part-skim mozzarella and cucumber.",
            5,
            [
                "Lay out the turkey.",
                "Add cheese and cucumber, then roll.",
            ],
            [
                ("s174572", 85, "Deli turkey breast", "3 oz"),
                ("s170847", 28, "Part-skim mozzarella", "1 oz"),
                ("s168409", 60, "Cucumber", "1/3 cup"),
            ],
        ),
        (
            "salmon-rice-broccoli",
            "Salmon, rice, and broccoli",
            ["dinner"],
            ["dinner"],
            "Cooked salmon with rice and broccoli.",
            25,
            [
                "Cook or warm the salmon, rice, and broccoli.",
                "Drizzle the salmon with the oil.",
            ],
            [
                ("s175168", 130, "Cooked salmon", "4.5 oz"),
                ("s168878", 150, "Cooked white rice", "3/4 cup"),
                ("s169967", 120, "Cooked broccoli", "1 cup"),
                ("s171413", 4, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "beef-stir-fry",
            "Lean beef stir-fry",
            ["dinner"],
            ["high-protein", "dinner"],
            "93% lean beef with broccoli, pepper, and rice.",
            25,
            [
                "Stir-fry the beef, then the broccoli and pepper, using the oil.",
                "Serve over the rice.",
            ],
            [
                ("s174755", 120, "Lean ground beef, cooked", "4 oz"),
                ("s169967", 120, "Cooked broccoli", "1 cup"),
                ("s170108", 80, "Red bell pepper", "2/3 medium"),
                ("s168878", 140, "Cooked white rice", "3/4 cup"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "chicken-sweet-potato",
            "Chicken and sweet potato",
            ["dinner"],
            ["high-protein", "dinner"],
            "Roasted chicken breast, baked sweet potato, and green beans.",
            30,
            [
                "Heat the chicken, sweet potato, and green beans.",
                "Finish with the oil, salt, and pepper.",
            ],
            [
                ("s171477", 140, "Roasted chicken breast", "5 oz"),
                ("s168483", 150, "Baked sweet potato", "1 medium"),
                ("s169141", 100, "Cooked green beans", "1 cup"),
                ("s171413", 4, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "turkey-chili",
            "Turkey chili bowl",
            ["dinner"],
            ["high-protein", "dinner"],
            "Lean turkey simmered with kidney beans, tomato, onion, and corn.",
            30,
            [
                "Warm the turkey with onion, tomato, beans, and corn.",
                "Simmer 10 minutes and season to taste.",
            ],
            [
                ("s172851", 120, "Lean ground turkey, cooked", "4 oz"),
                ("s173740", 130, "Kidney beans", "3/4 cup"),
                ("s170457", 100, "Tomato", "1 medium"),
                ("s170000", 40, "Onion", "1/4 medium"),
                ("s169999", 60, "Corn", "1/3 cup"),
            ],
        ),
        (
            "tofu-stir-fry",
            "Tofu veggie stir-fry",
            ["dinner"],
            ["dinner"],
            "Firm tofu with broccoli, pepper, and brown rice.",
            25,
            [
                "Sear the tofu in half the oil.",
                "Add broccoli and pepper with the rest of the oil.",
                "Serve over brown rice.",
            ],
            [
                ("s172448", 180, "Firm tofu", "6 oz"),
                ("s169967", 120, "Cooked broccoli", "1 cup"),
                ("s170108", 80, "Red bell pepper", "2/3 medium"),
                ("s169704", 150, "Cooked brown rice", "3/4 cup"),
                ("s171413", 6, "Olive oil", "1 1/2 tsp"),
            ],
        ),
        (
            "pork-potato-plate",
            "Pork tenderloin plate",
            ["dinner"],
            ["high-protein", "dinner"],
            "Roasted pork tenderloin with potato and green beans.",
            30,
            [
                "Heat the pork, potato, and green beans.",
                "Drizzle with the oil.",
            ],
            [
                ("s167905", 140, "Roasted pork tenderloin", "5 oz"),
                ("s170440", 180, "Boiled potato", "1 medium"),
                ("s169141", 100, "Cooked green beans", "1 cup"),
                ("s171413", 4, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "shrimp-fajitas",
            "Shrimp fajita plate",
            ["dinner"],
            ["high-protein", "dinner"],
            "Cooked shrimp with pepper, onion, corn tortillas, and salsa.",
            20,
            [
                "Warm the shrimp with pepper and onion in the oil.",
                "Serve with tortillas and salsa.",
            ],
            [
                ("s175180", 140, "Cooked shrimp", "5 oz"),
                ("s170108", 100, "Red bell pepper", "1 medium"),
                ("s170000", 50, "Onion", "1/3 medium"),
                ("s175036", 48, "Corn tortillas", "2 tortillas"),
                ("s174524", 40, "Salsa", "2 tbsp"),
                ("s171413", 4, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "cod-potatoes",
            "Cod and potatoes",
            ["dinner"],
            ["high-protein", "dinner"],
            "Baked cod with potato and green beans.",
            25,
            [
                "Heat the cod, potato, and green beans.",
                "Drizzle the fish with the oil and season.",
            ],
            [
                ("s171956", 160, "Cooked cod", "5.5 oz"),
                ("s170440", 180, "Boiled potato", "1 medium"),
                ("s169141", 100, "Cooked green beans", "1 cup"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "chicken-broccoli",
            "Chicken and broccoli",
            ["lunch", "dinner"],
            ["high-protein", "lunch", "dinner"],
            "A bigger chicken portion with broccoli and no rice.",
            15,
            [
                "Warm the chicken and broccoli.",
                "Toss with the oil.",
            ],
            [
                ("s171477", 180, "Roasted chicken breast", "6 oz"),
                ("s169967", 150, "Cooked broccoli", "1 1/2 cups"),
                ("s171413", 5, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "tilapia-rice",
            "Tilapia and rice",
            ["dinner"],
            ["high-protein", "dinner"],
            "Cooked tilapia with rice and broccoli.",
            20,
            [
                "Warm the tilapia, rice, and broccoli.",
                "Season the fish and add the oil.",
            ],
            [
                ("s175177", 160, "Cooked tilapia", "5.5 oz"),
                ("s168878", 140, "Cooked white rice", "3/4 cup"),
                ("s169967", 80, "Cooked broccoli", "3/4 cup"),
                ("s171413", 4, "Olive oil", "1 tsp"),
            ],
        ),
        (
            "tuna-egg-plate",
            "Tuna and egg plate",
            ["lunch", "snack"],
            ["high-protein", "lunch", "snack"],
            "Tuna, a hard-boiled egg, and cucumber.",
            5,
            [
                "Plate the tuna, egg, and cucumber.",
            ],
            [
                ("s171986", 85, "Tuna in water, drained", "3 oz"),
                ("s173424", 50, "Hard-boiled egg", "1 large"),
                ("s168409", 80, "Cucumber", "1/2 cup"),
            ],
        ),
        (
            "apple-peanut-butter",
            "Apple and peanut butter",
            ["snack"],
            ["snack"],
            "A medium apple with a tablespoon of peanut butter.",
            3,
            [
                "Slice the apple and serve it with the peanut butter.",
            ],
            [
                ("s171688", 182, "Apple", "1 medium"),
                ("s172470", 16, "Peanut butter", "1 tbsp"),
            ],
        ),
        (
            "hummus-carrots",
            "Hummus and carrots",
            ["snack"],
            ["snack"],
            "Carrot sticks with a few tablespoons of hummus.",
            3,
            [
                "Slice the carrots and serve with hummus.",
            ],
            [
                ("s174289", 40, "Hummus", "2 1/2 tbsp"),
                ("s170393", 100, "Carrots", "1 cup sticks"),
            ],
        ),
        (
            "edamame-cup",
            "Edamame",
            ["snack"],
            ["high-protein", "snack"],
            "A cup of prepared edamame.",
            8,
            [
                "Steam or microwave the edamame.",
                "Sprinkle with a little salt if you want.",
            ],
            [
                ("s168411", 120, "Prepared edamame", "1 cup"),
            ],
        ),
        (
            "yogurt-honey",
            "Yogurt and honey",
            ["breakfast", "snack"],
            ["high-protein", "breakfast", "snack"],
            "Nonfat Greek yogurt with a spoon of honey.",
            2,
            [
                "Stir the honey into the yogurt.",
            ],
            [
                ("f330137", 170, "Nonfat Greek yogurt", "2/3 cup"),
                ("s169640", 10, "Honey", "2 tsp"),
            ],
        ),
        (
            "banana-skim-milk",
            "Banana and skim milk",
            ["snack"],
            ["snack"],
            "A banana with a glass of skim milk.",
            2,
            [
                "Pour the milk and eat it with the banana.",
            ],
            [
                ("s173944", 118, "Banana", "1 medium"),
                ("s171269", 245, "Skim milk", "1 cup"),
            ],
        ),
        (
            "rice-cake-cottage",
            "Cottage cheese rice cakes",
            ["snack"],
            ["high-protein", "snack"],
            "Two plain rice cakes with low-fat cottage cheese.",
            3,
            [
                "Spread the cottage cheese on the rice cakes.",
            ],
            [
                ("s170250", 18, "Plain rice cakes", "2 cakes"),
                ("s172182", 120, "Low-fat cottage cheese", "1/2 cup"),
            ],
        ),
    ]

    recipes = [recipe(foods, *spec) for spec in specs]
    meals = {m for r in recipes for m in r["meals"]}
    needed = {"breakfast", "lunch", "dinner", "snack"}
    if meals != needed:
        raise SystemExit("missing meal coverage: " + str(needed - meals))
    hp = sum(1 for r in recipes if "high-protein" in r["tags"])
    if hp < 12:
        raise SystemExit("expected more high-protein recipes")
    payload = {
        "meta": {
            "source": "USDA FoodData Central",
            "license": "Public domain (CC0 1.0)",
            "basis": "Each recipe is one serving. Ingredient kcal and macros are USDA per-100 g values times the gram weight, rounded to 0.1. Recipe totals are the sum of those rounded ingredients.",
            "count": len(recipes),
        },
        "recipes": recipes,
    }
    OUT.write_text(json.dumps(payload, indent=2) + "\n")
    print(f"wrote {OUT} ({len(recipes)} recipes, {hp} high-protein)")


if __name__ == "__main__":
    main()
