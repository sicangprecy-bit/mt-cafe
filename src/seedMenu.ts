
import { menuItems, categories } from "./data/menu";

async function importMenu() {
    try {
        const response = await fetch(
            "http://localhost:5000/api/seed-menu",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    categories,
                    menuItems
                })
            }
        );

        const result = await response.json();

        console.log("M&T CAFE MENU IMPORT:", result);

    } catch (error) {
        console.error("Menu import failed:", error);
    }
}

importMenu();
