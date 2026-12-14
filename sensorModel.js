import db from "./database.js";

export async function saveReading(temperature, humidity) {
    const sql = `
        INSERT INTO sensor_readings
        (temperature, humidity)
        VALUES (?, ?)
    `;

    const [result] = await db.execute(sql, [
        temperature,
        humidity
    ]);

    return result.insertId;
}

export async function getReadings() {
    const [rows] = await db.execute(`
        SELECT * FROM sensor_readings
        ORDER BY recorded_at ASC
    `);

    return rows;
}

export async function getAverages() {
    const [rows] = await db.execute(`
        SELECT AVG(temperature) AS avg_temperature,
               AVG(humidity) AS avg_humidity
        FROM sensor_readings
    `);

    return rows[0];
}