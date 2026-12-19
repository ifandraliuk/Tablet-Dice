const assert = require("assert").strict;
const User = require("../models/userModel");
const { getFraction, getGeneral, updateLevel } = require("./playerController");

function createResponse() {
  return {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

async function testOrigins() {
  const original = User.findById;
  try {
    const cases = [
      [{ origin: "Land Thamor" }, "Land Thamor", "Thamor"],
      [{ "origin ": "Land Thamor" }, "Land Thamor", "Thamor"],
      [{ origin: "Stadt Welles", "origin ": "Land Thamor" }, "Stadt Welles", "Welles"],
    ];
    for (const [general, expectedOrigin, expectedFraction] of cases) {
      User.findById = async () => User.hydrate({ name: "test", pwd: "test", general });
      const generalResponse = createResponse();
      await getGeneral({ user: { id: "user" } }, generalResponse, (error) => { throw error; });
      assert.equal(generalResponse.statusCode, 200);
      assert.equal(generalResponse.body.origin, expectedOrigin);

      const fractionResponse = createResponse();
      await getFraction({ user: { id: "user" } }, fractionResponse, (error) => { throw error; });
      assert.equal(fractionResponse.statusCode, 200);
      assert.equal(fractionResponse.body, expectedFraction);
    }

    for (const general of [{}, { "origin ": "  " }]) {
      User.findById = async () => User.hydrate({ name: "test", pwd: "test", general });
      const response = createResponse();
      await getFraction({ user: { id: "user" } }, response, (error) => { throw error; });
      assert.equal(response.statusCode, 404);
      assert.equal(response.body.message, "Herkunft nicht gefunden");
    }
    User.findById = async () => null;
    const response = createResponse();
    await getGeneral({ user: { id: "user" } }, response, (error) => { throw error; });
    assert.equal(response.statusCode, 500);
  } finally {
    User.findById = original;
  }
}

async function testLevelUp() {
  const original = User.findByIdAndUpdate;
  try {
    for (const [level, expectedPoints] of [[5, 71], [10, 71], [9, 70]]) {
      let updateCalls = 0;
      User.findByIdAndUpdate = async () => ({
        level,
        pointsLeft: 70,
        updateOne: async (change) => {
          updateCalls += 1;
          assert.deepEqual(change, { $inc: { pointsLeft: 1 } });
        },
      });
      const response = {
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
      };
      await updateLevel({ user: { id: "user" } }, response, (error) => { throw error; });
      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.body, { level, pointsLeft: expectedPoints });
      assert.equal(updateCalls, level % 5 === 0 ? 1 : 0);
    }
  } finally {
    User.findByIdAndUpdate = original;
  }
}

testOrigins().then(testLevelUp).then(() => {
  console.log("Character origins: passed");
  console.log("Level-up attribute point response: passed");
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
