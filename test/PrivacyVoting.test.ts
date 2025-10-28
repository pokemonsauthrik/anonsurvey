import { expect } from "chai";
import hre from "hardhat";
const { ethers } = hre;
import { PrivacyVoting } from "../typechain-types";

describe("PrivacyVoting FHE Contract", function () {
    let privacyVoting: PrivacyVoting;
    let owner: any;
    let addr1: any;

    beforeEach(async function () {
        [owner, addr1] = await ethers.getSigners();

        const PrivacyVotingFactory = await ethers.getContractFactory("PrivacyVoting");
        privacyVoting = await PrivacyVotingFactory.deploy();
        await privacyVoting.waitForDeployment();
    });

    describe("Survey Creation", function () {
        it("Should create a survey with valid options", async function () {
            const options = ["Option A", "Option B", "Option C"];
            const tx = await privacyVoting.createSurvey(
                "Test Survey",
                "This is a test survey",
                options,
                7 // 7 days
            );

            await tx.wait();

            const count = await privacyVoting.getSurveyCount();
            expect(count).to.equal(1);
        });

        it("Should reject survey with less than 2 options", async function () {
            const options = ["Option A"];
            
            await expect(
                privacyVoting.createSurvey(
                    "Invalid Survey",
                    "This survey has only 1 option",
                    options,
                    7
                )
            ).to.be.revertedWith("At least 2 options required");
        });

        it("Should reject survey with more than 10 options", async function () {
            const options = Array.from({ length: 11 }, (_, i) => `Option ${i + 1}`);
            
            await expect(
                privacyVoting.createSurvey(
                    "Invalid Survey",
                    "This survey has 11 options",
                    options,
                    7
                )
            ).to.be.revertedWith("Max 10 options allowed");
        });
    });

    describe("Survey Retrieval", function () {
        beforeEach(async function () {
            const options = ["Yes", "No", "Maybe"];
            await privacyVoting.createSurvey(
                "Test Survey",
                "A simple test survey",
                options,
                7
            );
        });

        it("Should retrieve survey details", async function () {
            const survey = await privacyVoting.getSurvey(0);
            
            expect(survey.id).to.equal(0);
            expect(survey.title).to.equal("Test Survey");
            expect(survey.description).to.equal("A simple test survey");
            expect(survey.options.length).to.equal(3);
            expect(survey.active).to.be.true;
        });

        it("Should return correct survey count", async function () {
            const count = await privacyVoting.getSurveyCount();
            expect(count).to.equal(1);
        });
    });

    describe("Encrypted Voting", function () {
        beforeEach(async function () {
            const options = ["Option A", "Option B"];
            await privacyVoting.createSurvey(
                "Voting Test",
                "Test encrypted voting",
                options,
                7
            );
        });

        it("Should reject vote for non-existent survey", async function () {
            const inputHandle = ethers.zeroPadValue("0x01", 32);
            const inputProof = "0x";

            await expect(
                privacyVoting.castEncryptedVote(999, 0, inputHandle, inputProof)
            ).to.be.revertedWith("Survey does not exist");
        });

        it("Should reject vote for invalid option", async function () {
            const inputHandle = ethers.zeroPadValue("0x01", 32);
            const inputProof = "0x";

            await expect(
                privacyVoting.castEncryptedVote(0, 5, inputHandle, inputProof)
            ).to.be.revertedWith("Invalid option");
        });
    });

    describe("Survey State Management", function () {
        beforeEach(async function () {
            const options = ["A", "B"];
            await privacyVoting.createSurvey(
                "State Test",
                "Test survey state",
                options,
                1 // 1 day
            );
        });

        it("Should have active survey after creation", async function () {
            const survey = await privacyVoting.getSurvey(0);
            expect(survey.active).to.be.true;
        });
    });
});
