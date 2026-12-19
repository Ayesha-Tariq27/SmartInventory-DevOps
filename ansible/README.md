# Ansible Configuration Management

## Overview
Ansible is used to automate server configuration
and manage Docker service on the EC2 instance.

## Project Structure

- inventory/: Contains server inventory.
- playbooks/: Contains server check playbook.
- roles/docker/: Manages Docker service.
- site.yml: Main Ansible playbook.

## Configuration Tasks

1. Check server hostname.
2. Check Ubuntu operating system.
3. Ensure Docker service is enabled.
4. Ensure Docker service is running.
5. Verify Docker service status.

## Execution

Run the main playbook:

ansible-playbook -i ansible/inventory/inventory.ini ansible/site.yml

## Verification

The playbook was tested successfully.

Result:
- Successful tasks: 6
- Failed tasks: 0
- Changed tasks: 0

## Idempotency

Ansible ensures Docker remains enabled and running
without making unnecessary changes.
