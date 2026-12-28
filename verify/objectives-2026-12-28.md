<!-- The owner's "All updated Objectives" Google Doc (ID 1C9MhVjNyXHJ_i3mPthaBNRmB3A0_sG8UJmzv_H3Lddo), its Network+ (V9), Security+ (V8) and CySA+ (V4) sections, word for word, read 28 December 2026 (unchanged since the copy the owner confirmed on 26 December 2026: "Yes, these are current"). A snapshot: the doc is the source. verify/objectives.mjs checks every tag in js/kd/data.js against it. -->

## **Network+ (V9) exam objectives summary**

### **Networking concepts (23%)**

  - **OSI model layers:** physical, data link, network, transport, session, presentation, application.
  - **Networking appliances:** routers, switches, firewalls, IDS/IPS, load balancers, proxies, NAS, SAN, and wireless devices.
  - **Cloud concepts:** NFV, VPC, network security groups, cloud gateways, deployment models (public, private, hybrid), service models (SaaS, IaaS, PaaS).
  - **Ports and protocols:** FTP, SFTP, SSH, Telnet, SMTP, DNS, DHCP, HTTP, HTTPS, SNMP, LDAP, RDP, SIP.
  - **Traffic types:** unicast, multicast, anycast, broadcast.
  - **Transmission media:** wireless (802.11, cellular, satellite), wired (fiber, coaxial, DAC).
  - **Transceivers and connectors:** SC, LC, ST, MPO, RJ11, RJ45, F-type, BNC.
  - **Network topologies:** mesh, hybrid, star/hub and spoke, spine and leaf, point-to-point, three-tier, and collapsed core.
  - **IPv4 addressing:** public vs. private, APIPA, RFC1918, loopback, subnetting (VLSM, CIDR), and address classes (A, B, C, D, E).

### **Network implementation (20%)**

  - **Routing technologies:** static and dynamic routing (BGP, EIGRP, OSPF), route selection, NAT, PAT, FHRP, VIP, and subinterfaces.
  - **Switching technologies:** VLANs, interface configuration, spanning tree, MTU, and jumbo frames.
  - **Wireless devices:** channels, frequency options, SSID, network types, encryption, guest networks, authentication, antennas, and access points.
  - **Physical installations:** installation implications, power considerations, and environmental factors.

### **Network operations (19%)**

  - **Documentation:** physical vs. logical diagrams, rack diagrams, cable maps, network diagrams, asset inventory, IPAM, SLA, and wireless surveys.
  - **Life-cycle management:** EOL, EOS, software management, and decommissioning.
  - **Change management:** request process tracking.
  - **Configuration management:** production, backup, baseline configurations.
  - **Network monitoring:** SNMP, flow data, packet capture, baseline metrics, log aggregation, API integration, and port mirroring.
  - **Disaster recovery:** RPO, RTO, MTTR, MTBF, cold/warm/hot sites, active-active/passive, and testing.
  - **Network services:** DHCP, SLAAC, DNS, NTP, PTP, and NTS.
  - **Access and management:** VPNs, SSH, GUI, API, and console.

### **Network security (14%)**

  - **Logical security:** encryption (data in transit/rest), PKI, IAM, MFA, SSO, RADIUS, LDAP, SAML, TACACS+, time-based authentication, authorization, least privilege, role-based access control, and geofencing.
  - **Physical security:** cameras and locks.
  - **Deception technologies:** honeypot and honeynet.
  - **Security terminology:** risk, vulnerability, exploit, threat, and CIA triad.
  - **Audits and compliance:** data locality, PCI DSS, and GDPR.
  - **Network segmentation:** IoT, IIoT, SCADA, ICS, OT, guest, and BYOD.
  - **Types of attacks:** DoS/DDoS, VLAN hopping, MAC flooding, ARP poisoning/spoofing, DNS poisoning/spoofing, rogue devices/services, evil twin, on-path attack, and social engineering (phishing, dumpster diving, shoulder surfing, tailgating).
  - **Security features and defense:** device hardening, NAC, key management, ACL, URL/content filtering, trusted vs. untrusted zones, and screened subnet.

### **Network troubleshooting (24%)**

  - **Troubleshooting methodology:** identifying the problem, establishing a theory, testing, planning, and implementing a solution, verifying functionality, and documenting findings.
  - **Cabling and physical interface issues:** cable issues (incorrect type, signal degradation, improper termination, TX/RX transposed), interface issues (increasing counters, port status), and hardware issues (PoE, transceiver mismatch, signal strength).
  - **Network services issues:** switching issues (STP, VLAN assignment, ACLs), routing issues (routing table and default routes), address pool exhaustion, and incorrect gateway/IP/subnet mask.
  - **Performance issues:** congestion, latency, packet loss, and wireless interference.
  - **Tools and protocols:** protocol analyzers, command line tools, cable testers, and Wi-Fi analyzers.

## **Security+ (V8) exam objectives summary**

### **General Security Concepts (16%)**

  - **Compare and contrast various types of security controls:** Understand how layered security controls work together to protect systems and data.
  - **Demonstrate the impact of change management processes on security:** Understand how planning, testing, approvals, and documentation help maintain secure environments.
  - **Explain the importance of using appropriate cryptographic solutions:** Apply encryption, certificates, hashing, digital signatures, and key management practices.

### **Threats, Vulnerabilities, and Attacks (24%)**

  - **Compare and contrast common threat actors and motivations:** Understand who conducts attacks and why organizations are targeted.
  - **Explain common threat vectors and attack surfaces:** Identify how attacks target users, systems, applications, networks, cloud resources, and supply chains.
  - **Analyze indicators of malicious activity:** Recognize signs associated with malware, social engineering, credential attacks, and other security threats.
  - **Examine common vulnerabilities and associated risks:** Evaluate vulnerabilities and help determine mitigation priorities.
  - **Explain the security risks associated with artificial intelligence (AI):** Identify risks related to AI systems, models, prompts, privacy, and data exposure.

### **Security Architecture (19%)**

  - **Compare and contrast security implications of different architecture models:** Understand security considerations across cloud, hybrid, on-premises, and operational technology environments.
  - **Apply security principles to secure enterprise infrastructure:** Support secure system design, access controls, segmentation, and connectivity.
  - **Understand concepts related to data protection:** Protect sensitive information throughout its lifecycle.
  - **Explain the importance of resilience and recovery in security architectures:** Support continuity through backups, redundancy, recovery planning, and testing.

### **Security Operations (27%)**

  - **Apply common security techniques to computing resources:** Help secure endpoints, networks, applications, and data.
  - **Explain asset management concepts and practices:** Manage hardware, software, and data assets throughout their lifecycle.
  - **Analyze indicators of vulnerabilities and implement appropriate mitigation strategies:** Identify, prioritize, remediate, and validate vulnerabilities.
  - **Describe security monitoring and alerting concepts:** Use logs, alerts, dashboards, and security tools to identify potential threats.
  - **Manage identity and access controls:** Support authentication, authorization, federation, and privileged access management.
  - **Explain the importance of automation and orchestration in security operations:** Improve efficiency through automation, integrations, and AI-assisted workflows.
  - **Implement incident response activities:** Support preparation, detection, containment, recovery, and lessons learned.
  - **Use data sources to support investigations:** Analyze evidence and security data during investigations.

### **Security Program Management and Oversight (14%)**

  - **Define elements of an effective security governance program:** Apply policies, standards, procedures, and security guidance.
  - **Manage security risk management processes and concepts:** Assess, communicate, and manage organizational risk.
  - **Explain third-party risk management concepts:** Evaluate and monitor vendor and partner security risks.
  - **Support security compliance and privacy considerations:** Support regulatory, legal, compliance, and privacy requirements.
  - **Compare and contrast audits and assessments:** Participate in audits, reviews, testing, and assessments.
  - **Promote security awareness practices:** Help strengthen organizational security through education and awareness.

## **CySA+ (V4) exam objectives summary**

### **Security Operations (34%)**

  - **Explain system and network architecture concepts in security operations:** Security architecture components, identity concepts, and logging practices that support secure environments.
  - **Analyze indicators of potential malicious activity:** Suspicious activity across networks, endpoints, cloud, and identity systems.
  - **Use tools to determine malicious activity:** SIEM, EDR, packet analysis tools, and threat intelligence platforms.
  - **Explain threat intelligence and threat-hunting concepts:** Frameworks, data sources, and methods used to identify and investigate threats.
  - **Describe efficiency and process improvement in security operations:** Automation, workflows, and processes used to improve operational efficiency.
  - **Summarize concepts related to the use of AI in security operations:** Use cases, risks, and governance considerations.

### **Vulnerability Management (26%)**

  - **Implement the appropriate vulnerability scanning method:** Tools and techniques used to identify vulnerabilities across systems, networks, and applications.
  - **Analyze output from vulnerability assessment tools:** Vulnerabilities, findings, and security gaps identified through scan results.
  - **Prioritize and mitigate vulnerabilities:** Risk-based approaches using scoring systems, threat intelligence, and business context.
  - **Explain concepts related to control types, risks, and vulnerability management:** Controls, policies, and compliance practices used to manage risk.

### **Incident Response and Management (24%)**

  - **Summarize concepts related to attack methodology frameworks:** Models such as MITRE ATT\&CK and the Cyber Kill Chain.
  - **Outline the incident response process:** Phases including preparation, detection, analysis, containment, eradication, and recovery.
  - **Implement incident response techniques:** Triage, evidence handling, escalation, remediation, and root cause identification.

### **Reporting and Communication (16%)**

  - **Explain vulnerability management reporting and communication:** Reports, dashboards, and communication activities used to present findings and support escalation during security events.
  - **Describe security operations, incident response reporting, and communication:** Incident documentation, post-incident reviews, and metrics such as detection time, response time, and remediation effectiveness.
