import React from "react";
import { config } from "@/config/index.js";
import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import ComponentsAttachments from "@/images/spok-go-messaging/components-attachements.png";
import ComponentsHoverStates from "@/images/spok-go-messaging/components-hover-states.png";
import ComponentsQuickProfiles from "@/images/spok-go-messaging/components-quick-profile.png";
import ComponentsQuickMessages from "@/images/spok-go-messaging/components-quick-responses.png";
import Conversation from "@/images/spok-go-messaging/messaging-conversation-tab.png";
import Files from "@/images/spok-go-messaging/messaging-files-tab.png";
import Members from "@/images/spok-go-messaging/messaging-members-tab.png";
import NewChat from "@/images/spok-go-messaging/messaging-new-chat.png";
import ResultAlert from "@/images/spok-go-messaging/messaging-result-alert.png";
import ResultHistory from "@/images/spok-go-messaging/messaging-results-history.png";
import ResultDetails from "@/images/spok-go-messaging/messaging-results-result.png";
import HeroImage from "@/images/spok-go-messaging/spok-go-messaging-header.png";

import type { Metadata } from "next";
import { Link } from "@/components/link";

export const metadata: Metadata = {
  title: `Spok Go: Activity Inbox — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="spok_go_messaging">
      <Hero heroImg={HeroImage.src}>
        <p className="smalls">Project </p>
        <h1>Spok Go: Activity Inbox</h1>
      </Hero>

      <ChunkyIndent>
        <div className="row">
          <div className="col-md-7">
            <h3>Spok Go is a clinical collaboration platform </h3>
            <hr className="tick" />
            <p>
              Spok Go is a clinical communication platform. Its goal is to be a
              unified platform for healthcare providers to collaborate. A
              hospital might have several disparate systems (Paging, Messaging,
              EHR (Electronic Health Records), Scheduling, Nurse Call, etc.)
              which are not able to effectively talk to one another. For
              example, a doctor might have one system where they get messages
              from other providers and another system they receive test results
              that were ordered for their patient. Spok Go is meant to be a
              bridge between these systems and the user, providing them with one
              location to effectively collaborate and get the information they
              need to provide the best and most efficient care possible.{" "}
            </p>
            <p>
              Spok Go as a platform has many different services and integrations
              to enable care across a hospital. But the heart of the system is
              the Activity Inbox where users can receive and send activities
              within the system. The most basic of these activities are
              messages, but the interface needs to be flexible to support Lab
              Results, Radiology Results, Nurse Call Alerts, and activities
              integrated into Spok Go by third-party systems.{" "}
            </p>
            <p>
              I worked with our team to design an interface for the webapp side
              of the application that was both user friendly and flexible.{" "}
            </p>
          </div>
          <div className="col col-md-4 offset-lg-1">
            <p className="tinys">
              Team:
              <br />
              Pung Brooks - UX Lead
              <br />
              Casie Mergen - Sr. UX, Mobile
            </p>
          </div>
        </div>
      </ChunkyIndent>

      <div className="bg__light__blue container_bg">
        <Chunky>
          <div className="row">
            <div className="col col-md-6 offset-lg-1">
              <h2>Messaging </h2>
            </div>
          </div>
          <div className="small-spacer"></div>
          <div className="row">
            <div className="col col-lg-10">
              <img src={Conversation.src} className="mockup-styler" alt="" />
            </div>
          </div>
          <div className="small-spacer"></div>
          <div className="row">
            <div className="col col-lg-10 offset-lg-2">
              <img src={Members.src} className="mockup-styler" alt="" />
            </div>
          </div>
          <div className="small-spacer"></div>
          <div className="row">
            <div className="col col-lg-10">
              <img src={Files.src} className="mockup-styler" alt="" />
            </div>
          </div>
          <div className="small-spacer"></div>
          <div className="row">
            <div className="col col-lg-10 offset-lg-2">
              <img src={NewChat.src} className="mockup-styler" alt="" />
            </div>
          </div>
        </Chunky>
      </div>

      <Chunky>
        <div className="small-spacer"></div>
        <div className="row">
          <div className="col col-md-8">
            <img
              src={ComponentsQuickMessages.src}
              alt="a screenshot showing the messaging UI for quick responses"
            />
            <p className="descriptor">Quick Responses</p>
          </div>
        </div>
        <div className="small-spacer"></div>
        <div className="row">
          <div className="col col-md-8 offset-md-4">
            <img
              src={ComponentsAttachments.src}
              alt="a screenshot showing how to add attachments"
            />
            <p className="descriptor">Attachments</p>
          </div>
        </div>
        <div className="small-spacer"></div>
        <div className="row">
          <div className="col col-md-8">
            <img
              src={ComponentsHoverStates.src}
              alt="a screenshot showing the UI of the messaging bubbles"
            />
            <p className="descriptor">Message Bubbles</p>
          </div>
        </div>
        <div className="small-spacer"></div>
        <div className="row">
          <div className="col col-md-8 offset-md-4">
            <img
              src={ComponentsQuickProfiles.src}
              alt="a screenshot showing a cursor hovering over a users name and it displaying their info"
            />
            <p className="descriptor">Quick Profiles</p>
          </div>
        </div>
      </Chunky>

      <div className="bg__light__blue container_bg">
        <Chunky>
          <div className="row">
            <div className="col col-md-6 offset-lg-1">
              <h2>Clinical Results </h2>
            </div>
          </div>
          <div className="small-spacer"></div>
          <div className="row">
            <div className="col col-lg-10">
              <img src={ResultAlert.src} className="mockup-styler" alt="" />
            </div>
          </div>
          <div className="small-spacer"></div>
          <div className="row">
            <div className="col col-lg-10 offset-lg-2">
              <img src={ResultDetails.src} className="mockup-styler" alt="" />
            </div>
          </div>
          <div className="small-spacer"></div>
          <div className="row">
            <div className="col col-lg-10">
              <img src={ResultHistory.src} className="mockup-styler" alt="" />
            </div>
          </div>
        </Chunky>
      </div>
    </MainTemplate>
  );
}
