/**
 * Node test environment whose tests can move to another time zone with `setTimeZone(zone)`.
 * Assigning `process.env.TZ` inside a test does nothing: Jest hands tests a copy of `process.env`.
 */
const { TestEnvironment } = require('jest-environment-node');

class TimeZoneEnvironment extends TestEnvironment {
    async setup() {
        await super.setup();
        const originalZone = process.env.TZ;
        this.restoreTimeZone = () => {
            if (originalZone === undefined) delete process.env.TZ;
            else process.env.TZ = originalZone;
        };
        this.global.setTimeZone = (zone) => {
            process.env.TZ = zone;
        };
    }

    async teardown() {
        this.restoreTimeZone();
        await super.teardown();
    }
}

module.exports = TimeZoneEnvironment;
