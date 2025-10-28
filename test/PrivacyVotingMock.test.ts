import { expect } from "chai";
import hre from "hardhat";
const { ethers } = hre;
import { PrivacyVotingMock } from "../typechain-types";

describe("PrivacyVotingMock Contract", function () {
    let privacyVoting: PrivacyVotingMock;
    let owner: any;
    let addr1: any;
    let addr2: any;

    beforeEach(async function () {
        [owner, addr1, addr2] = await ethers.getSigners();

        const PrivacyVotingFactory = await ethers.getContractFactory("PrivacyVotingMock");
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
                7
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

    describe("Voting", function () {
        beforeEach(async function () {
            const options = ["Yes", "No", "Maybe"];
            await privacyVoting.createSurvey(
                "Test Survey",
                "A simple test survey",
                options,
                7
            );
        });

        it("Should allow user to vote", async function () {
            const tx = await privacyVoting.connect(addr1).castVote(0, 0);
            await tx.wait();

            const survey = await privacyVoting.getSurvey(0);
            expect(survey.votes[0]).to.equal(1);
        });

        it("Should prevent double voting", async function () {
            await privacyVoting.connect(addr1).castVote(0, 0);

            await expect(
                privacyVoting.connect(addr1).castVote(0, 1)
            ).to.be.revertedWith("Already voted");
        });

        it("Should allow multiple users to vote", async function () {
            await privacyVoting.connect(addr1).castVote(0, 0);
            await privacyVoting.connect(addr2).castVote(0, 1);

            const survey = await privacyVoting.getSurvey(0);
            expect(survey.votes[0]).to.equal(1);
            expect(survey.votes[1]).to.equal(1);
        });

        it("Should reject vote for invalid option", async function () {
            await expect(
                privacyVoting.connect(addr1).castVote(0, 5)
            ).to.be.revertedWith("Invalid option");
        });
    });

    describe("Survey Retrieval", function () {
        beforeEach(async function () {
            const options = ["A", "B"];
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
            expect(survey.options.length).to.equal(2);
            expect(survey.active).to.be.true;
        });

        it("Should return correct survey count", async function () {
            const count = await privacyVoting.getSurveyCount();
            expect(count).to.equal(1);
        });
    });
});
