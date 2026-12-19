
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region  = "ap-south-1"
  profile = "terraform-admin"
}

resource "aws_instance" "smartinventory" {
  ami           = "ami-01545e17d67f713fd"
  instance_type = "t3.micro"

  subnet_id = "subnet-0ac13df2275e00144"

  vpc_security_group_ids = [
    "sg-05f8e1aabd05ac2e8"
  ]

  key_name = "SmartInventory-Key"

  root_block_device {
  delete_on_termination = true
  }

  tags = {
    Name = "SmartInventory-DevOps-Server"
  }

  lifecycle {
    prevent_destroy = true
  }
}
