import express from "express";
import { saveReading, getReadings, getAverages } from "./sensorModel.js";
import "dotenv/config";
import { sendSMS } from "./twilio.js";
import path from "path";
import { fileURLToPath } from "url";

const app = express();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json());

let lastAlert = 0;
const alertCooldown = 30 * 60 * 1000;

app.post("/api/sensor", async (req, res) => {

    console.log("Received from Arduino:");
    console.log(req.body);

    const temperature = Number(req.body.temperature);
    const humidity = Number(req.body.humidity);

    if (Number.isNaN(temperature) || Number.isNaN(humidity)) {
        return res.status(400).json({
            message: "Invalid sensor data"
        });
    }

    try {

       const id = await saveReading(temperature, humidity);

        console.log("Saved to database. ID:", id);

        if (temperature < 5 && Date.now() - lastAlert >= alertCooldown) {
            lastAlert = Date.now();

            sendSMS(
                process.env.MY_PHONE_NUMBER,
                `Temperature alert! Current temperature: ${temperature} C`
            ).catch(error => console.error("SMS error:", error.message));
}

        res.json({
            message: "Sensor data received and saved"
        });

    } catch (error) {

        console.error("Database error:", error);

        res.status(500).json({
            message: "Database error"
        });
    }
});

app.post("/api/sms", async (req, res) => {

    const message = req.body.message;

    if (typeof message !== "string" || !message.trim()) {
        return res.status(400).json({
            message: "Missing or invalid SMS message"
        });
    }

    try {

        const sid = await sendSMS(
            process.env.MY_PHONE_NUMBER,
            message
        );

        res.status(200).json({
            message: "SMS submitted successfully",
            sid: sid
        });

    } catch (error) {

        console.error("SMS error:", error);

        res.status(500).json({
            message: "Failed to send SMS"
        });
    }
});

app.get("/api/readings", async (req, res) => {
    try {
        const readings = await getReadings();
        res.json(readings);
    } catch (error) {
        res.status(500).json({ message: "Database error" });
    }
});

app.get("/api/averages", async (req, res) => {
    try {
        const averages = await getAverages();
        res.json(averages);
    } catch (error) {
        res.status(500).json({ message: "Database error" });
    }
});

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "dashboard.html"));
});

app.get("/style.css", (req, res) => {
    res.sendFile(path.join(__dirname, "style.css"));
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
